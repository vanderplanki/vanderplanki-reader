import { PasswordKeyProtector } from './passwordKeyProtector';

// The ways to the key of an encrypted envelope. A database file can have another one (protection by the operating
// system), which only works on the computer that wrote it. The reader uses the recovery key.
export interface KeyProtectors {
    readonly recoveryKey: PasswordKeyProtector | undefined;
}
