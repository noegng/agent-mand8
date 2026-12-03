// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {MandateToken, MandateGovernor} from "../src/Mandates.sol";

interface Vm {
    function warp(uint256 time) external;
    function prank(address sender) external;
    function expectEmit(bool, bool, bool, bool, address emitter) external;
}

contract GovernorTest {
    Vm constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));
    address constant reserve = address(0xa);
    address constant growth = address(0xb);
    address constant otherHolder = address(0xc);

    MandateToken token;
    MandateGovernor governor;

    event VoteCast(address indexed voter, uint256 proposalId, uint8 support, uint256 weight, string reason);

    function setUp() public {
        token = new MandateToken(100_100);
        governor = new MandateGovernor(token, 1, 600);
        token.transfer(address(governor), 100_000);
        token.transfer(otherHolder, 40);
        token.delegate(reserve);
        vm.prank(otherHolder);
        token.delegate(growth);
    }

    function openVote(string memory description) internal returns (uint256 id) {
        address[] memory targets = new address[](1);
        targets[0] = address(token);
        bytes[] memory actions = new bytes[](1);
        actions[0] = abi.encodeCall(token.transfer, (address(0xd), 30_000));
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

    function testTreasuryAndVotesAreSeparate() public view {
        require(token.balanceOf(address(governor)) == 100_000, "treasury");
        require(token.getVotes(reserve) == 60 && token.getVotes(growth) == 40, "delegated votes");
        require(token.decimals() == 0, "decimals");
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
