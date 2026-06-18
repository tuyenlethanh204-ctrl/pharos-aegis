// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import {Script, console2} from "forge-std/Script.sol";
import {AntibodyRegistry} from "../src/AntibodyRegistry.sol";

/// @notice Deploys the AntibodyRegistry to Pharos.
/// @dev    TREASURY and ARBITER are optional env vars; both default to the
///         broadcasting deployer when unset.
///
/// Usage:
///   forge script script/Deploy.s.sol:Deploy \
///     --rpc-url $PHAROS_RPC_URL --private-key $PRIVATE_KEY --broadcast
contract Deploy is Script {
    function run() external returns (AntibodyRegistry reg) {
        address treasury = vm.envOr("TREASURY", address(0));
        address arbiter = vm.envOr("ARBITER", address(0));

        vm.startBroadcast();
        reg = new AntibodyRegistry(treasury, arbiter);
        vm.stopBroadcast();

        console2.log("AntibodyRegistry deployed at:", address(reg));
        console2.log("  treasury:", reg.treasury());
        console2.log("  arbiter :", reg.arbiter());
        console2.log("  K       :", reg.K());
        console2.log("  checkFee:", reg.checkFee());
    }
}
