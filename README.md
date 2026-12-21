# Passphrase setup

The local passphrase is kept in `.env`, which Git ignores. Generate the browser config before running the static site:

```powershell
node .\build-config.js
```

For GitHub Pages, add a repository Actions secret named `OWNER_PASSPHRASE` and set Pages to deploy with GitHub Actions. The workflow generates the ignored `config.js` during deployment.

This hides the value from the Git source, not from visitors: a static website must send its JavaScript configuration to the browser, where it can be inspected.