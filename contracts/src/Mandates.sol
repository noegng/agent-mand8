// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {ERC20} from "oz/token/ERC20/ERC20.sol";
import {ERC20Votes} from "oz/token/ERC20/extensions/ERC20Votes.sol";
import {EIP712} from "oz/utils/cryptography/EIP712.sol";
import {IVotes} from "oz/governance/utils/IVotes.sol";
import {Governor} from "oz/governance/Governor.sol";
import {GovernorVotes} from "oz/governance/extensions/GovernorVotes.sol";
import {GovernorCountingSimple} from "oz/governance/extensions/GovernorCountingSimple.sol";

/// Jeton de test sans décimales. Il porte les voix des détenteurs et la trésorerie gardée par le Governor.
/// Horloge en secondes, pour rapprocher le snapshot des horodatages HCS (docs/interfaces.md).
contract MandateToken is ERC20Votes {
    constructor(uint256 supply) ERC20("Mandate Demo", "MDEMO") EIP712("Mandate Demo", "1") {
        _mint(msg.sender, supply);
    }

    function decimals() public pure override returns (uint8) {
        return 0;
    }

    function clock() public view override returns (uint48) {
        return uint48(block.timestamp);
    }

    function CLOCK_MODE() public pure override returns (string memory) {
        return "mode=timestamp";
    }
}

/// Governor de démonstration : quorum symbolique, délai et durée de vote en secondes fixés au déploiement.
/// Seul le vote compte pour la démo ; l'exécution de l'allocation est hors périmètre.
contract MandateGovernor is GovernorVotes, GovernorCountingSimple {
    uint256 private immutable _votingDelay;
    uint256 private immutable _votingPeriod;

    constructor(IVotes token, uint256 delaySeconds, uint256 periodSeconds)
        Governor("Mandates")
        GovernorVotes(token)
    {
        _votingDelay = delaySeconds;
        _votingPeriod = periodSeconds;
    }

    function votingDelay() public view override returns (uint256) {
        return _votingDelay;
    }

    function votingPeriod() public view override returns (uint256) {
        return _votingPeriod;
    }

    function quorum(uint256) public pure override returns (uint256) {
        return 1;
    }
}
