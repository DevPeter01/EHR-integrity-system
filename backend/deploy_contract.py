"""
Deploy EHRRegistry smart contract to Ganache.
Run this ONCE before starting the backend:
    python deploy_contract.py
Requires: Ganache running on http://127.0.0.1:7545
"""
import json
import os
import sys

def main():
    # Ensure py-solc-x is available
    try:
        import solcx
    except ImportError:
        print("Installing py-solc-x...")
        os.system(f'"{sys.executable}" -m pip install py-solc-x')
        import solcx

    from web3 import Web3

    # Install and set solc version
    print("Downloading Solidity compiler (solc 0.8.0)...")
    solcx.install_solc('0.8.0')
    solcx.set_solc_version('0.8.0')

    # Read contract source
    contract_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'EHRRegistry.sol')
    if not os.path.exists(contract_path):
        print(f"ERROR: Contract file not found at {contract_path}")
        sys.exit(1)

    with open(contract_path, 'r') as f:
        source = f.read()

    print("Compiling EHRRegistry.sol...")
    compiled = solcx.compile_source(source, output_values=['abi', 'bin'])
    contract_id, contract_interface = compiled.popitem()
    abi = contract_interface['abi']
    bytecode = contract_interface['bin']

    # Save ABI for runtime use by blockchain.py
    abi_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'EHRRegistry_abi.json')
    with open(abi_path, 'w') as f:
        json.dump(abi, f, indent=2)
    print(f"ABI saved to {abi_path}")

    # Connect to Ganache
    ganache_url = os.getenv("GANACHE_URL", "http://127.0.0.1:7545")
    w3 = Web3(Web3.HTTPProvider(ganache_url))

    if not w3.is_connected():
        print(f"\nERROR: Cannot connect to Ganache at {ganache_url}")
        print("Please start Ganache and try again.")
        sys.exit(1)

    print(f"Connected to Ganache at {ganache_url}")
    print(f"Available accounts: {len(w3.eth.accounts)}")

    # Deploy contract
    deployer = w3.eth.accounts[0]
    print(f"\nDeploying from account: {deployer}")

    Contract = w3.eth.contract(abi=abi, bytecode=bytecode)
    tx_hash = Contract.constructor().transact({'from': deployer})
    tx_receipt = w3.eth.wait_for_transaction_receipt(tx_hash)
    contract_address = tx_receipt.contractAddress

    print(f"Contract deployed at: {contract_address}")
    print(f"Deployment TX hash: {tx_hash.hex()}")

    # Authorize deployer account as staff (so backend can call addRecord)
    contract = w3.eth.contract(address=contract_address, abi=abi)
    tx = contract.functions.authorizeStaff(deployer).transact({'from': deployer})
    w3.eth.wait_for_transaction_receipt(tx)
    print(f"Authorized {deployer} as staff on the contract")

    # Save deployment configuration for blockchain.py
    config = {
        "contract_address": contract_address,
        "deployer": deployer,
        "ganache_url": ganache_url
    }
    config_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'contract_config.json')
    with open(config_path, 'w') as f:
        json.dump(config, f, indent=2)
    print(f"Config saved to {config_path}")

    print("\n" + "=" * 60)
    print("DEPLOYMENT COMPLETE!")
    print("=" * 60)
    print(f"  Contract Address : {contract_address}")
    print(f"  Admin Account    : {deployer}")
    print(f"  Ganache URL      : {ganache_url}")
    print("=" * 60)
    print("\nYou can now start the backend with:")
    print("  python -m uvicorn main:app --host 0.0.0.0 --port 8001")


if __name__ == "__main__":
    main()
