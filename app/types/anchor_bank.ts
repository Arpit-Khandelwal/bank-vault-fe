export type AnchorBank = {
    "address": string;
    "metadata": {
        "name": string;
        "version": string;
        "spec": string;
        "description": string;
    };
    "version": "0.1.0",
    "name": "anchor_bank",
    "instructions": [
        {
            "name": "create",
            "discriminator": [24, 30, 200, 40, 5, 28, 7, 119],
            "accounts": [
                {
                    "name": "piggyBank",
                    "isMut": true,
                    "isSigner": false
                },
                {
                    "name": "signer",
                    "isMut": true,
                    "isSigner": true
                },
                {
                    "name": "systemProgram",
                    "isMut": false,
                    "isSigner": false
                }
            ],
            "args": []
        },
        {
            "name": "deposit",
            "discriminator": [242, 35, 198, 137, 82, 225, 242, 182],
            "accounts": [
                {
                    "name": "piggyBank",
                    "isMut": true,
                    "isSigner": false
                },
                {
                    "name": "signer",
                    "isMut": true,
                    "isSigner": true
                },
                {
                    "name": "systemProgram",
                    "isMut": false,
                    "isSigner": false
                }
            ],
            "args": [
                {
                    "name": "amount",
                    "type": "u64"
                }
            ]
        },
        {
            "name": "withdraw",
            "discriminator": [183, 18, 70, 156, 148, 109, 161, 34],
            "accounts": [
                {
                    "name": "piggyBank",
                    "isMut": true,
                    "isSigner": false
                },
                {
                    "name": "signer",
                    "isMut": true,
                    "isSigner": true
                },
                {
                    "name": "systemProgram",
                    "isMut": false,
                    "isSigner": false
                }
            ],
            "args": [
                {
                    "name": "amount",
                    "type": "u64"
                }
            ]
        }
    ],
    "accounts": [
        {
            "name": "PiggyBank",
            "discriminator": [167, 112, 229, 150, 179, 144, 232, 243],
            "type": {
                "kind": "struct",
                "fields": [
                    {
                        "name": "owner",
                        "type": "publicKey"
                    },
                    {
                        "name": "bump",
                        "type": "u8"
                    }
                ]
            }
        }
    ]
};
