# Contributing to Silicon

Bug reports, documentation improvements, and focused pull requests are welcome. Please follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Report an issue

Use the [GitHub issue tracker](https://github.com/0xNana/silicon/issues). For a bug, include the affected route, steps to reproduce it, and what you expected to happen. For data discrepancies, include the public pool or token address and the UTC time you checked it. Remove API keys and other private information from logs and screenshots.

For a larger change, open an issue first so maintainers can discuss the problem and the proposed scope.

## Open a pull request

1. Fork the repository, create a branch, and follow the [local setup instructions](README.md#getting-started).
2. Keep the change focused. Update the documentation when setup instructions or user-facing behavior change.
3. Run `npm run typecheck` and `npm run build`. For UI or data changes, exercise the affected flow in the browser and check any relevant empty, missing-data, or error states.
4. In the pull request, explain what changed and how you verified it. Link the issue when applicable and include screenshots for visible changes.

Keep CoinGecko calls and credentials on the server. Use `.env.local` for local credentials and add only empty values or placeholders to `.env.example`.
