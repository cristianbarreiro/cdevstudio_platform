export interface ContactPerson {
  name: string;
  email: string;
  phone: string;
  role: string;
}

export interface Client {
  id: string;
  companyName: string;
  industry: string;
  taxId: string;
  contactPerson: ContactPerson;
  status: 'active' | 'lead' | 'inactive';
  totalProjectsCount: number;
  activeProjectsCount: number;
  totalSpentUsd: number;
  createdAt: string;
  updatedAt: string;
}
