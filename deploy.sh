#!/bin/bash

# =========================================================
# deploy.sh: Automates Git, GitHub CLI (gh), and Vercel CLI (vercel) operations.
# optimized for safety, robustness, and flexibility.
# =========================================================

# Exit immediately if a command exits with a non-zero status
set -e

# --- Colors for Output ---
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# --- Trap for cleanup/error handling ---
cleanup() {
    # restore cursor if needed, etc.
    :
}
trap cleanup EXIT

# Check for required CLI tools
if ! command -v gh &> /dev/null || ! command -v vercel &> /dev/null || ! command -v git &> /dev/null; then
    echo -e "${RED}Error: Required CLI tools (gh, vercel, git) are not installed or not in your PATH.${NC}"
    echo "Ensure 'gh auth login' and 'vercel login' are complete."
    exit 1
fi

# Get the directory where the script is located (for reference if needed)
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# EXECUTION_DIR defaults to the current working directory
EXECUTION_DIR="$(pwd)"

REPO_NAME=""
PROJECT_PATH=""
CUSTOM_DOMAIN=""

echo -e "${BLUE}=== Automated Deployment Script ===${NC}"
echo "Running in: $EXECUTION_DIR"

# --- Project Selection Logic ---
# Logic:
# 1. If the current directory has subdirectories AND is not a project itself (no package.json/requirements.txt etc), ask to select.
# 2. Otherwise, assume current directory IS the project.

IS_ROOT_PROJECT=false
if [ -f "$EXECUTION_DIR/package.json" ] || [ -f "$EXECUTION_DIR/requirements.txt" ] || [ -f "$EXECUTION_DIR/main.py" ] || ls "$EXECUTION_DIR"/*.csproj 1> /dev/null 2>&1; then
    IS_ROOT_PROJECT=true
fi

if [ "$IS_ROOT_PROJECT" = false ] && find "$EXECUTION_DIR" -maxdepth 1 -mindepth 1 -type d | grep -q .; then
    echo -e "${YELLOW}Multiple potential projects detected.${NC}"
    echo "Please select which project to deploy (or Press Enter to use current folder anyway):"
    
    # Get directories and add "Current Folder" option
    directories=(*/)
    
    PS3="Select a project number: "
    select selected_dir in "${directories[@]}"; do
        if [[ -n "$selected_dir" ]]; then
            RAW_NAME="${selected_dir%/}"
            REPO_NAME=$(echo "$RAW_NAME" | tr '[:upper:]' '[:lower:]' | sed 's/[^a-z0-9._-]/-/g')
            PROJECT_PATH="${EXECUTION_DIR}/${RAW_NAME}"
            echo -e "\nProceeding with selected project: ${GREEN}$REPO_NAME${NC}"
            break
        else
            echo "Assuming current directory is the project."
            PROJECT_PATH="$EXECUTION_DIR"
            RAW_NAME="$(basename "$EXECUTION_DIR")"
            REPO_NAME=$(echo "$RAW_NAME" | tr '[:upper:]' '[:lower:]' | sed 's/[^a-z0-9._-]/-/g')
            break
        fi
    done
else
    RAW_NAME="$(basename "$EXECUTION_DIR")"
    REPO_NAME=$(echo "$RAW_NAME" | tr '[:upper:]' '[:lower:]' | sed 's/[^a-z0-9._-]/-/g')
    PROJECT_PATH="$EXECUTION_DIR"
fi

if [ -z "$PROJECT_PATH" ]; then
    echo -e "${RED}Could not determine project path. Exiting.${NC}"
    exit 1
fi

# Switch to project directory
cd "$PROJECT_PATH" || exit 1

# --- Gitignore Template Detection ---
detect_gitignore_template() {
    if [ -f "package.json" ]; then
        echo "Node"
    elif [ -f "requirements.txt" ] || [ -f "main.py" ] || [ -f "setup.py" ]; then
        echo "Python"
    elif ls *.csproj 1> /dev/null 2>&1; then
        echo "VisualStudio"
    else
        echo ""
    fi
}

TEMPLATE=$(detect_gitignore_template)

# --- Function definitions ---

generate_local_gitignore() {
    local template=$1
    if [ -z "$template" ]; then return; fi
    
    if [ -f ".gitignore" ]; then
        echo -e "${YELLOW}.gitignore already exists. Skipping generation.${NC}"
        return
    fi
     
    echo "Downloading .gitignore template for $template..."
    
    # Map template names to standard GitHub gitignore names
    local url=""
    case "$template" in
        "Node") url="https://raw.githubusercontent.com/github/gitignore/main/Node.gitignore" ;;
        "Python") url="https://raw.githubusercontent.com/github/gitignore/main/Python.gitignore" ;;
        "VisualStudio") url="https://raw.githubusercontent.com/github/gitignore/main/VisualStudio.gitignore" ;;
    esac
    
    if [ -n "$url" ]; then
        if curl -sL "$url" -o .gitignore; then
             echo -e "${GREEN}.gitignore created.${NC}"
        else
             echo -e "${RED}Failed to download .gitignore. Continuing without it.${NC}"
        fi
    fi
}

# Function to create a GitHub repository using the GitHub CLI
create_github_repo() {
    local repo_name=$1
    echo "Creating GitHub repository: $repo_name" >&2

    # Run the command and capture standard error (stderr)
    # Silence stdout
    local ignore_flag=""
    # We generate .gitignore locally now, so we don't use --gitignore flag here to avoid conflicts
    
    if gh repo create "$repo_name" --public --description "Automated deployment." --clone=false >&2; then
        gh repo view "$repo_name" --json url --jq '.url'
        return 0
    else
        echo "Failed to create GitHub repository." >&2
        return 1
    fi
}

# Function to initialize git locally and push
initialize_git_repo() {
    local remote_url=$1
    local template=$2

    # 1. Generate gitignore BEFORE adding files
    generate_local_gitignore "$template"

    if [ -d ".git" ]; then
        echo "Git repository already initialized."
    else
        echo "Initializing local Git repository..."
        git init > /dev/null
    fi

    echo "Staging files..."
    git add . > /dev/null
    
    # Check if there are changes to commit
    if ! git diff-index --quiet HEAD -- 2>/dev/null; then
         git commit -m "Initial commit (Automated)" > /dev/null
         echo "Initial commit created."
    else
         echo "Nothing to commit."
    fi

    # Add or set the remote
    if git remote | grep -q "^origin$"; then
        echo "Setting remote origin URL: $remote_url"
        git remote set-url origin "$remote_url"
    else
        echo "Adding remote origin: $remote_url"
        git remote add origin "$remote_url"
    fi
    
    echo "Pushing to GitHub..."
    # Attempt to pull first just in case repo wasn't empty (though we made it)
    git push -u origin main || {
        echo -e "${YELLOW}Push failed. Attempting rebase...${NC}"
        git pull --rebase origin main
        git push -u origin main
    }
    
    echo -e "${GREEN}GitHub sync complete${NC}"
}

# Function to deploy to Vercel
deploy_to_vercel() {
    local repo_name=$1

    echo "Deploying to Vercel..."
    
    # 1. Link to Vercel Project (enables Git integration)
    # This might require user interaction if not already linked
    # We use --yes to skip confirmation prompts where possible.
    
    DEPLOY_URL=$(vercel --prod --yes)

    if [ $? -eq 0 ]; then
        echo -e "${GREEN}Successfully deployed to Vercel${NC}"
        echo "Deployment URL: $DEPLOY_URL"
        
        # Try to connect git. 
        echo -e "${YELLOW}Attempting to connect Vercel project to GitHub repo for CI/CD...${NC}"
        if command -v vercel &> /dev/null; then
             # vercel git connect requires a project to be linked first.
             # We simply inform the user as this step is often interactive.
             echo "To enable automatic deployments on git push, run: 'vercel git connect'"
        fi
    else
        echo -e "${RED}Failed to deploy to Vercel.${NC}"
        echo "Error Details: $DEPLOY_URL"
        exit 1
    fi
}

add_custom_domain() {
    local domain_name=$1
    if [ -n "$domain_name" ]; then
        echo "Adding custom domain: $domain_name..."
        if vercel domains add "$domain_name"; then
            echo -e "${GREEN}Domain added.${NC}"
        else
            echo -e "${RED}Failed to add domain.${NC}"
        fi
    fi
}


# --- PLAN & CONFIRM ---

echo -e "\n${BLUE}--- DEPLOYMENT PLAN ---${NC}"
echo "Project:        $PROJECT_PATH"
echo "Repo Name:      $REPO_NAME"
echo "Git Rules:      $TEMPLATE (Auto-detected)"

if [ -d ".git" ]; then 
    echo -e "Mode:           ${YELLOW}UPDATE (Existing Git Repo)${NC}"
else
    echo -e "Mode:           ${GREEN}NEW DEPLOYMENT${NC}"
fi

read -p "Enter a custom domain (optional, press Enter to skip): " CUSTOM_DOMAIN

# --- EXECUTION ---

if [ -d ".git" ]; then
    # UPDATE MODE
    REMOTE_URL=$(git remote get-url origin 2>/dev/null || echo "")
    
    if [[ "$REMOTE_URL" == *"github.com"* ]]; then
        echo "Updating existing repository..."
        
        # Ensure we have the latest
        git pull --rebase origin main || echo -e "${YELLOW}Pull failed or no remote ref. Proceeding...${NC}"
        
        git add .
        git commit -m "Update deployment $(date)" || echo "No changes to commit"
        
        git push origin main
        
        deploy_to_vercel "$REPO_NAME"
        add_custom_domain "$CUSTOM_DOMAIN"
        
        echo -e "\n${GREEN}Update Complete.${NC}"
        read -p "Press any key to exit..."
        exit 0
    else
        echo -e "${YELLOW}Git is initialized but remote is not GitHub or not found.${NC}"
        echo "Remote: $REMOTE_URL"
        read -p "Do you want to add this remote and deploy? (y/n) " choice
        
        if [[ "$choice" != "y" ]]; then 
             echo "Cancelled."
             exit 0
        fi
    fi
fi

# NEW DEPLOYMENT (or Adding Remote)

# 1. Capture REMOTE_URL if we are creating a new one
if [ -z "$REMOTE_URL" ]; then
    echo "Creating remote repository..."
    # Capture the output from the function which echos the URL to stdout
    # The function uses >&2 for logs, preserving stdout for the URL
    if ! REMOTE_URL=$(create_github_repo "$REPO_NAME"); then
         # If the function returns non-zero, capture failed. Use separate error handling.
         echo -e "${RED}Could not create repository. It might already exist.${NC}"
         echo "If it exists, run 'git remote add origin <url>' manually then rerun script."
         read -p "Press any key to exit..."
         exit 1
    fi
fi

# 2. Local Git Setup (Safe Order: .gitignore -> init -> add -> commit -> push)
initialize_git_repo "$REMOTE_URL" "$TEMPLATE"

# 3. Vercel
deploy_to_vercel "$REPO_NAME"
add_custom_domain "$CUSTOM_DOMAIN"

echo -e "\n${GREEN}Deployment Complete!${NC}"
echo "Your project is now on GitHub and Vercel."
read -p "Press any key to exit..."
