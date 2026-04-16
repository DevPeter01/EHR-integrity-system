"""
Blockchain integration module for MedChain EHR.
Provides: hashing, on-chain storage, and on-chain verification.

FIX-1: Real smart contract calls via Web3.py
FIX-3: Always uses SHA-256 (no keccak/sha256 flip-flop)
"""
from web3 import Web3
import json
import os
import hashlib

GANACHE_URL = os.getenv("GANACHE_URL", "http://127.0.0.1:7545")
w3 = Web3(Web3.HTTPProvider(GANACHE_URL))

# Lazy-loaded contract instance
_contract = None
_contract_load_attempted = False


def _load_contract():
    """Load the deployed smart contract. Returns contract instance or None."""
    global _contract, _contract_load_attempted
    if _contract_load_attempted:
        return _contract
    _contract_load_attempted = True

    base_dir = os.path.dirname(os.path.abspath(__file__))
    config_path = os.path.join(base_dir, 'contract_config.json')
    abi_path = os.path.join(base_dir, 'EHRRegistry_abi.json')

    if not os.path.exists(config_path) or not os.path.exists(abi_path):
        print("WARNING: Smart contract not deployed.")
        print("  Run 'python deploy_contract.py' to deploy EHRRegistry to Ganache.")
        print("  Falling back to database-only hash storage.")
        return None

    try:
        with open(config_path) as f:
            config = json.load(f)
        with open(abi_path) as f:
            abi = json.load(f)

        address = w3.to_checksum_address(config["contract_address"])
        _contract = w3.eth.contract(address=address, abi=abi)
        print(f"Smart contract loaded at {address}")
        return _contract
    except Exception as e:
        print(f"WARNING: Failed to load smart contract: {e}")
        return None


def get_web3():
    return w3


def hash_record(record_data: dict) -> str:
    """Create a deterministic SHA-256 hash of record data.
    
    FIX-3: Always uses SHA-256 — never flips between keccak and sha256.
    This ensures hash consistency regardless of Ganache connectivity.
    """
    record_string = json.dumps(record_data, sort_keys=True, default=str)
    return "0x" + hashlib.sha256(record_string.encode()).hexdigest()


def store_on_blockchain(record_id: str, record_hash: str) -> str:
    """Store a record hash on the blockchain via the EHRRegistry smart contract.
    
    FIX-1: Actually calls contract.functions.addRecord() instead of returning mock.
    
    Args:
        record_id: Unique identifier for the record (e.g., "consultation-42")
        record_hash: SHA-256 hash of the record data
    
    Returns:
        Transaction hash as hex string, or None if blockchain is unavailable
    """
    contract = _load_contract()
    if not contract or not w3.is_connected():
        print(f"WARNING: Blockchain offline — record '{record_id}' hash stored in DB only")
        return None
    try:
        deployer = w3.eth.accounts[0]
        tx_hash = contract.functions.addRecord(record_id, record_hash).transact(
            {'from': deployer}
        )
        receipt = w3.eth.wait_for_transaction_receipt(tx_hash)
        tx_hex = receipt.transactionHash.hex()
        print(f"BLOCKCHAIN TX: {tx_hex} | record='{record_id}'")
        return tx_hex
    except Exception as e:
        print(f"WARNING: Blockchain storage failed for '{record_id}': {e}")
        return None


def get_blockchain_hash(record_id: str) -> str:
    """Retrieve the stored hash for a record from the blockchain.
    
    Returns:
        The hash string stored on-chain, or None if not found/offline
    """
    contract = _load_contract()
    if not contract or not w3.is_connected():
        return None
    try:
        result = contract.functions.getRecordHash(record_id).call()
        return result if result else None
    except Exception:
        # Record doesn't exist on-chain or contract error
        return None


def verify_on_blockchain(record_id: str, provided_hash: str) -> bool:
    """Verify a record hash against the blockchain-stored value.
    
    Returns:
        True if hashes match, False if mismatch, None if blockchain unavailable
    """
    contract = _load_contract()
    if not contract or not w3.is_connected():
        return None
    try:
        return contract.functions.verifyRecord(record_id, provided_hash).call()
    except Exception:
        return None
