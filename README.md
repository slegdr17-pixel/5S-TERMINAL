# 5S Corporate Website

A lightweight static website for 5S. No build step or package installation is required.

## Deploy with Cloudflare Pages

1. In Cloudflare, open **Workers & Pages**.
2. Choose **Create application → Pages → Connect to Git**.
3. Select the GitHub repository `slegdr17-pixel/5S-TERMINAL`.
4. Set the production branch to `main`.
5. Choose **None** as the framework preset.
6. Leave the build command empty.
7. Set the build output directory to `/` (if the dashboard rejects this, use `.`).
8. Save and deploy.

The site entry point is `index.html` at the repository root.

## Before publishing

- Verify the contact email address in `index.html`. The current `hello@5s.global` address is a placeholder and should be replaced with an inbox you control or removed.
- Verify that the domain `5s.global` is owned and configured before using it in public materials.
- Review all product descriptions and legal wording before submitting the site to accelerators or regulators.

## Scope and accuracy

The site distinguishes current venture direction from planned capabilities. It does not claim that all eight domains are live, that 5S has regulatory authorization, or that public macro datasets provide real-time exchange market data.