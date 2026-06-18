// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import {Script, console2} from "forge-std/Script.sol";
import {AntibodyRegistry} from "../src/AntibodyRegistry.sol";

/// @notice Seeds a deployed registry with a few illustrative ADDRESS antibodies
///         so a fresh deployment has something to screen against in a demo.
/// @dev    Requires env var REGISTRY (the deployed address).
///         Set DEMO_MATURE=true to lower K to 1 on this instance so single-key
///         seeds mature immediately and `checkAddress` returns BLOCK — handy for
///         a local/testnet demo, NOT a production setting.
///
/// Usage:
///   REGISTRY=0x... DEMO_MATURE=true \
///   forge script script/Seed.s.sol:Seed --rpc-url $PHAROS_RPC_URL \
///     --private-key $PRIVATE_KEY --broadcast
contract Seed is Script {
    function run() external {
        AntibodyRegistry reg = AntibodyRegistry(vm.envAddress("REGISTRY"));
        bool demoMature = vm.envOr("DEMO_MATURE", false);

        // Illustrative threat addresses (placeholders for a demo seed).
        address drainer = 0x000000000000000000000000000000000000bad1;
        address phisher = 0x000000000000000000000000000000000000bAD2;
        address mixer = 0x000000000000000000000000000000000000bAD3;

        vm.startBroadcast();

        if (demoMature && reg.owner() == msg.sender) {
            reg.setK(1);
        }

        uint256 id1 = reg.publishAddress{
            value: reg.requiredBondFor(reg.keyForAddress(drainer), AntibodyRegistry.Severity.CRITICAL)
        }(
            drainer, AntibodyRegistry.Severity.CRITICAL, "ipfs://demo/drainer-evidence.json"
        );
        uint256 id2 = reg.publishAddress{
            value: reg.requiredBondFor(reg.keyForAddress(phisher), AntibodyRegistry.Severity.HIGH)
        }(
            phisher, AntibodyRegistry.Severity.HIGH, "ipfs://demo/phishing-router-evidence.json"
        );
        uint256 id3 = reg.publishAddress{
            value: reg.requiredBondFor(reg.keyForAddress(mixer), AntibodyRegistry.Severity.MEDIUM)
        }(
            mixer, AntibodyRegistry.Severity.MEDIUM, "ipfs://demo/sanctioned-mixer-evidence.json"
        );

        vm.stopBroadcast();

        console2.log("Seeded antibodies:", id1, id2, id3);
    }
}
