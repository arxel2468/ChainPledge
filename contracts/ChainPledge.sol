// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// @title ChainPledge - Decentralized Promise Keeper
/// @notice Make public promises with ETH stakes. Keep them or lose your stake.
/// @author Amit Pandit

contract ChainPledge {
    
    // ============================================
    // TYPES
    // ============================================
    
    enum PledgeStatus {
        Active,     // Pledge is ongoing
        Completed,  // Witness confirmed completion
        Failed,     // Maker admitted failure or deadline passed
        Claimed     // Stake has been refunded
    }
    
    struct Pledge {
        uint256 id;
        address maker;          // Who made the pledge
        string description;     // What they promised
        uint256 stake;          // ETH locked (in wei)
        uint256 deadline;       // Unix timestamp
        address witness;        // Who verifies completion
        PledgeStatus status;
        uint256 createdAt;
    }
    
    // ============================================
    // STATE VARIABLES
    // ============================================
    
    mapping(uint256 => Pledge) public pledges;
    uint256 public pledgeCount;
    
    // Track pledges by user
    mapping(address => uint256[]) public userPledges;
    
    // Track pledges where user is witness
    mapping(address => uint256[]) public witnessPledges;
    
    // Minimum stake amount (0.001 ETH)
    uint256 public constant MIN_STAKE = 0.001 ether;
    
    // Minimum duration (1 day)
    uint256 public constant MIN_DURATION = 1 days;
    
    // ============================================
    // EVENTS
    // ============================================
    
    event PledgeCreated(
        uint256 indexed id,
        address indexed maker,
        address indexed witness,
        string description,
        uint256 stake,
        uint256 deadline
    );
    
    event PledgeCompleted(uint256 indexed id, address indexed maker);
    event PledgeFailed(uint256 indexed id, address indexed maker);
    event StakeRefunded(uint256 indexed id, address indexed maker, uint256 amount);
    event StakeForfeited(uint256 indexed id, address indexed witness, uint256 amount);
    
    // ============================================
    // ERRORS
    // ============================================
    
    error InsufficientStake();
    error InvalidDuration();
    error CannotWitnessSelf();
    error PledgeNotFound();
    error NotPledgeMaker();
    error NotPledgeWitness();
    error PledgeNotActive();
    error DeadlineNotPassed();
    error AlreadyClaimed();
    
    // ============================================
    // FUNCTIONS
    // ============================================
    
    /// @notice Create a new pledge with ETH stake
    /// @param _description What you're pledging to do
    /// @param _durationDays How many days to complete it
    /// @param _witness Address of person who will verify completion
    function createPledge(
        string calldata _description,
        uint256 _durationDays,
        address _witness
    ) external payable returns (uint256) {
        // Validations
        if (msg.value < MIN_STAKE) revert InsufficientStake();
        if (_durationDays < 1) revert InvalidDuration();
        if (_witness == msg.sender) revert CannotWitnessSelf();
        
        // Create pledge
        uint256 pledgeId = pledgeCount;
        uint256 deadline = block.timestamp + (_durationDays * 1 days);
        
        pledges[pledgeId] = Pledge({
            id: pledgeId,
            maker: msg.sender,
            description: _description,
            stake: msg.value,
            deadline: deadline,
            witness: _witness,
            status: PledgeStatus.Active,
            createdAt: block.timestamp
        });
        
        // Track for user and witness
        userPledges[msg.sender].push(pledgeId);
        witnessPledges[_witness].push(pledgeId);
        
        pledgeCount++;
        
        emit PledgeCreated(
            pledgeId,
            msg.sender,
            _witness,
            _description,
            msg.value,
            deadline
        );
        
        return pledgeId;
    }
    
    /// @notice Witness confirms the pledge was completed
    /// @param _pledgeId ID of the pledge to confirm
    function confirmComplete(uint256 _pledgeId) external {
        Pledge storage pledge = pledges[_pledgeId];
        
        if (pledge.maker == address(0)) revert PledgeNotFound();
        if (msg.sender != pledge.witness) revert NotPledgeWitness();
        if (pledge.status != PledgeStatus.Active) revert PledgeNotActive();
        
        pledge.status = PledgeStatus.Completed;
        
        emit PledgeCompleted(_pledgeId, pledge.maker);
    }
    
    /// @notice Maker claims refund after successful completion
    /// @param _pledgeId ID of the pledge to claim
    function claimRefund(uint256 _pledgeId) external {
        Pledge storage pledge = pledges[_pledgeId];
        
        if (pledge.maker == address(0)) revert PledgeNotFound();
        if (msg.sender != pledge.maker) revert NotPledgeMaker();
        if (pledge.status != PledgeStatus.Completed) revert PledgeNotActive();
        
        uint256 amount = pledge.stake;
        pledge.status = PledgeStatus.Claimed;
        pledge.stake = 0;
        
        // Transfer ETH back to maker
        (bool success, ) = payable(pledge.maker).call{value: amount}("");
        require(success, "Transfer failed");
        
        emit StakeRefunded(_pledgeId, pledge.maker, amount);
    }
    
    /// @notice Maker admits failure - stake goes to witness
    /// @param _pledgeId ID of the pledge
    function admitFailure(uint256 _pledgeId) external {
        Pledge storage pledge = pledges[_pledgeId];
        
        if (pledge.maker == address(0)) revert PledgeNotFound();
        if (msg.sender != pledge.maker) revert NotPledgeMaker();
        if (pledge.status != PledgeStatus.Active) revert PledgeNotActive();
        
        uint256 amount = pledge.stake;
        pledge.status = PledgeStatus.Failed;
        pledge.stake = 0;
        
        // Transfer stake to witness
        (bool success, ) = payable(pledge.witness).call{value: amount}("");
        require(success, "Transfer failed");
        
        emit PledgeFailed(_pledgeId, pledge.maker);
        emit StakeForfeited(_pledgeId, pledge.witness, amount);
    }
    
    /// @notice Witness can claim stake if deadline passed and not completed
    /// @param _pledgeId ID of the pledge
    function claimForfeit(uint256 _pledgeId) external {
        Pledge storage pledge = pledges[_pledgeId];
        
        if (pledge.maker == address(0)) revert PledgeNotFound();
        if (msg.sender != pledge.witness) revert NotPledgeWitness();
        if (pledge.status != PledgeStatus.Active) revert PledgeNotActive();
        if (block.timestamp <= pledge.deadline) revert DeadlineNotPassed();
        
        uint256 amount = pledge.stake;
        pledge.status = PledgeStatus.Failed;
        pledge.stake = 0;
        
        // Transfer stake to witness
        (bool success, ) = payable(pledge.witness).call{value: amount}("");
        require(success, "Transfer failed");
        
        emit PledgeFailed(_pledgeId, pledge.maker);
        emit StakeForfeited(_pledgeId, pledge.witness, amount);
    }
    
    // ============================================
    // VIEW FUNCTIONS
    // ============================================
    
    /// @notice Get all pledge IDs for a user
    function getUserPledges(address _user) external view returns (uint256[] memory) {
        return userPledges[_user];
    }
    
    /// @notice Get all pledge IDs where user is witness
    function getWitnessPledges(address _witness) external view returns (uint256[] memory) {
        return witnessPledges[_witness];
    }
    
    /// @notice Get full pledge details
    function getPledge(uint256 _pledgeId) external view returns (Pledge memory) {
        return pledges[_pledgeId];
    }
    
    /// @notice Check if deadline has passed
    function isExpired(uint256 _pledgeId) external view returns (bool) {
        return block.timestamp > pledges[_pledgeId].deadline;
    }
    
    /// @notice Get time remaining in seconds (0 if expired)
    function timeRemaining(uint256 _pledgeId) external view returns (uint256) {
        Pledge memory pledge = pledges[_pledgeId];
        if (block.timestamp >= pledge.deadline) return 0;
        return pledge.deadline - block.timestamp;
    }
}