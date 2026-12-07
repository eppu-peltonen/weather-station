# Weather Station Dashboard

## Working with Paja

Paja builds changes here from GitHub issues labelled `factory`: an agent writes the change, Vasara runs the commands in `.paja/checks`, and independent reviewer agents decide whether it lands. Paja's settings for this repository are in `.paja/`, read from the default branch.

Run the project's checks (listed in `.paja/checks`) before saying a change is done.

## Deploying

A merge never deploys: a pushed release tag (`v2026.12.07`) does, through `.github/workflows/deploy.yml` and the server's `saa-asema-deploy` (`deploy/README.md`). A change that adds a setting to `.env.example` puts it under the heading of the service that reads it; the next deploy stops until the server has it.
