// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract EHRRegistry {
    struct Record {
        string recordHash;
        uint256 timestamp;
        address storedBy;
        bool exists;
    }

    mapping(string => Record) private records;
    mapping(address => bool) private authorizedStaff;
    address public admin;

    event RecordAdded(string indexed recordId, string recordHash, address storedBy);
    event StaffAuthorized(address staff);

    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin can perform this action");
        _;
    }

    modifier onlyStaff() {
        require(authorizedStaff[msg.sender] || msg.sender == admin, "Not authorized");
        _;
    }

    constructor() {
        admin = msg.sender;
    }

    function authorizeStaff(address _staff) public onlyAdmin {
        authorizedStaff[_staff] = true;
        emit StaffAuthorized(_staff);
    }

    function addRecord(string memory _recordId, string memory _recordHash) public onlyStaff {
        require(!records[_recordId].exists, "Record already exists");
        
        records[_recordId] = Record({
            recordHash: _recordHash,
            timestamp: block.timestamp,
            storedBy: msg.sender,
            exists: true
        });

        emit RecordAdded(_recordId, _recordHash, msg.sender);
    }

    function verifyRecord(string memory _recordId, string memory _providedHash) public view returns (bool) {
        if (!records[_recordId].exists) return false;
        return keccak256(abi.encodePacked(records[_recordId].recordHash)) == keccak256(abi.encodePacked(_providedHash));
    }

    function getRecordHash(string memory _recordId) public view returns (string memory) {
        require(records[_recordId].exists, "Record does not exist");
        return records[_recordId].recordHash;
    }
}
