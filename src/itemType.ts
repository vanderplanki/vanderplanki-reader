// The types of the items that the reader comes across. There are more, e.g. for the audit log of a mail archive.
export type ItemType = 'fileArchive' | 'snapshot' | 'folder' | 'file' |
    'mailArchive' | 'mailCollection' | 'mailboxFolder' | 'mailMessage';
