// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {ERC20} from "oz/token/ERC20/ERC20.sol";
import {ERC20Votes} from "oz/token/ERC20/extensions/ERC20Votes.sol";
import {EIP712} from "oz/utils/cryptography/EIP712.sol";
import {IVotes} from "oz/governance/utils/IVotes.sol";
import {Governor} from "oz/governance/Governor.sol";
import {GovernorVotes} from "oz/governance/extensions/GovernorVotes.sol";
import {GovernorCountingSimple} from "oz/governance/extensions/GovernorCountingSimple.sol";

interface Vm {
    function warp(uint256 time) external;
    function prank(address sender) external;
    function expectEmit(bool, bool, bool, bool, address emitter) external;
}

contract DemoToken is ERC20Votes {
    constructor() ERC20("Demo", "DEMO") EIP712("Demo", "1") {
        _mint(msg.sender, 100);
    }

    function clock() public view override returns (uint48) {
        return uint48(block.timestamp);
    }

    function CLOCK_MODE() public pure override returns (string memory) {
        return "mode=timestamp";
    }
}

contract DemoGovernor is GovernorVotes, GovernorCountingSimple {
    constructor(IVotes token) Governor("Mandates") GovernorVotes(token) {}

    function votingDelay() public pure override returns (uint256) {
        return 1;
    }

    function votingPeriod() public pure override returns (uint256) {
        return 60;
    }

    function quorum(uint256) public pure override returns (uint256) {
        return 1;
    }
}

contract GovernorTest {
    Vm constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));
    address constant reserve = address(0xa);
    address constant growth = address(0xb);
    address constant otherHolder = address(0xc);

    DemoToken token;
    DemoGovernor governor;

    event VoteCast(address indexed voter, uint256 proposalId, uint8 support, uint256 weight, string reason);

    function setUp() public {
        token = new DemoToken();
        governor = new DemoGovernor(token);
        token.transfer(otherHolder, 40);
        token.delegate(reserve);
        vm.prank(otherHolder);
        token.delegate(growth);
    }

    function openVote(string memory description) internal returns (uint256 id) {
        address[] memory targets = new address[](1);
        targets[0] = address(token);
        bytes[] memory actions = new bytes[](1);
        actions[0] = abi.encodeCall(token.transfer, (address(0xd), 30));
        id = governor.propose(targets, new uint256[](1), actions, description);
        vm.warp(governor.proposalSnapshot(id) + 1);
    }

    function checkVote(address voter, uint256 id, uint8 support, uint256 weight, string memory reason) internal {
        vm.expectEmit(true, false, false, true, address(governor));
        emit VoteCast(voter, id, support, weight, reason);
        vm.prank(voter);
        require(governor.castVoteWithReason(id, support, reason) == weight, "unexpected weight");
        require(governor.hasVoted(id, voter), "receipt missing");
    }

    function testVotesAndRedelegation() public {
        uint256 first = openVote("Allocate 30");
        token.delegate(growth);
        checkVote(reserve, first, 0, 60, "Minimum reserve: nine months");
        checkVote(growth, first, 1, 40, "Minimum reserve: six months");
        (uint256 against, uint256 inFavor,) = governor.proposalVotes(first);
        require(against == 60 && inFavor == 40, "first tally");
        uint256 second = openVote("Allocate 30 again");
        require(governor.getVotes(reserve, governor.proposalSnapshot(second)) == 0, "old delegation");
        checkVote(growth, second, 1, 100, "New snapshot");
    }
}
