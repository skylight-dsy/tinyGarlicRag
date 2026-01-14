export interface DepartmentTreeNode {
  id: number;
  name: string;
  key: string;
  title: string;
  parentId: number | null;
  userCount?: number;
  children?: DepartmentTreeNode[];
}

export interface User {
  id: number;
  name: string;
  identity: string;
  email?: string;
  title?: string;
  department?: string;
  role: UserRole;
  enabled: number;
}

export type UserRole = "USER" | "ADMIN" | "LIBRARY_ADMIN";

export type ModalType = "addUser" | "department" | "permission" | "changeUserDept" | "editUser" | null;

export type SortType = "default" | "createTime" | "department" | "creator" | "permission";

export interface DepartmentOption {
  id: number;
  name: string;
}
