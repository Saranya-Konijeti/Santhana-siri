import { createHash } from 'node:crypto';

export const VISITOR_PAGE_HASH = createHash('sha256').update('/').digest('hex');
