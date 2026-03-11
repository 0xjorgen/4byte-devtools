# 4byte DevTools

A Chrome DevTools extension that decodes EVM calldata in JSON-RPC network requests using [4byte.directory](https://www.4byte.directory/).

When browsing dapps, this extension captures `eth_call`, `eth_sendTransaction`, and `eth_estimateGas` requests and automatically resolves the 4-byte function selector to its human-readable signature.

<img width="4372" height="1914" alt="Screenshot 2026-03-11 at 08 16 14 UTC@2x" src="https://github.com/user-attachments/assets/f0e9ed71-fa81-4275-810b-33ea8d24fb9d" />


## Install

1. Go to `chrome://extensions/`
2. Enable **Developer mode** (top right)
3. Click **Load unpacked**
4. Select this folder

## Usage

1. Open DevTools on any dapp
2. Click the **4byte** tab
3. Interact with the dapp — RPC calls with calldata appear automatically

Each entry shows:
- RPC method and resolved function signature
- Click to expand: target address, formatted calldata (selector highlighted, params split into 32-byte words), and RPC URL

Results are cached per selector for the lifetime of the panel.

## License

MIT
