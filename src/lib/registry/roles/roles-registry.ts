import { createRegistry } from '../registry';
import type { Role } from './role-type';

export const roles = createRegistry<Role>();
