# Push to GitHub - Instructions

## Step 1: Create a GitHub Repository

1. Go to: https://github.com/new
2. Repository name: `college-exam-system`
3. Leave everything as default (Private/Public as you prefer)
4. **DO NOT** check "Add a README file", ".gitignore", or "Choose a license"
5. Click "Create repository"

## Step 2: Connect and Push

After creating the repo, run these commands from the project root:

```bash
cd c:\Users\user\Desktop\clg_exam_system\college-exam-system

# Add the remote (replace USERNAME with your GitHub username)
git remote add origin https://github.com/USERNAME/college-exam-system.git

# Push to GitHub
git push -u origin master
```

## If you already have GitHub CLI installed:

```bash
cd c:\Users\user\Desktop\clg_exam_system\college-exam-system
gh repo create college-exam-system --private --source=. --remote=origin --push
```
