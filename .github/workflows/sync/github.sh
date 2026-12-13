# shellcheck shell=bash
# What the scripts beside this file ask GitHub about a branch of this repository, and how they
# leave a pull request. Sourced, not run. Reads GH_TOKEN.

# The number of the open pull request from the branch into the branch the run is on, or nothing.
open_pull_request() {
  gh api "repos/$GITHUB_REPOSITORY/pulls?state=open&head=$GITHUB_REPOSITORY_OWNER:$1&base=$GITHUB_REF_NAME" \
    --jq '.[0].number // empty'
}

# The commit the branch points at, or nothing when there is no such branch. matching-refs
# matches by prefix, so the exact ref is selected.
branch_tip() {
  gh api "repos/$GITHUB_REPOSITORY/git/matching-refs/heads/$1" \
    --jq ".[] | select(.ref == \"refs/heads/$1\") | .object.sha"
}

# Opens the pull request from the branch, or writes the body of the open one again, and prints
# its address.
#
#   put_pull_request <number of the open pull request, or empty> <branch> <title> <body file>
#
# The title is given to a new pull request only: a person may have reworded the open one's.
put_pull_request() {
  if [ -z "$1" ]; then
    gh api "repos/$GITHUB_REPOSITORY/pulls" -f "title=$3" -f "head=$2" -f "base=$GITHUB_REF_NAME" \
      -F "body=@$4" --jq .html_url
  else
    gh api -X PATCH "repos/$GITHUB_REPOSITORY/pulls/$1" -F "body=@$4" --jq .html_url
  fi
}
