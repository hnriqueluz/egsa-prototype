export interface MasterAccount {
  username: string;
  password: string;
  name: string;
  role: 'master';
  avatar?: string;
}

export const MASTER_ACCOUNTS: MasterAccount[] = [
  {
    username: 'demo.admin',
    password: 'demo-admin-password',
    name: 'Admin Demo',
    role: 'master'
  },
  {
    username: 'demo.gestor',
    password: 'demo-gestor-password',
    name: 'Gestor Demo',
    role: 'master'
  },
  {
    username: 'demo.operador',
    password: 'demo-operador-password',
    name: 'Operador Demo',
    role: 'master'
  }
];
