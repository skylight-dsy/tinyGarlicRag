// UserManagement/hooks/useDepartmentTree.ts

import { useMemo } from "react";
import { trpc } from "src/server/trpc/api";

import { DepartmentOption, DepartmentTreeNode } from "../types";

export function findNodeById(
  tree: DepartmentTreeNode[],
  id: string | number,
): DepartmentTreeNode | undefined {
  for (const node of tree) {
    if (String(node.key) === String(id)) return node;
    if (node.children) {
      const found = findNodeById(node.children, id);
      if (found) return found;
    }
  }
  return undefined;
}

export function useDepartmentTree(
  selectedCompanyId?: string | number,
  selectedDeptId?: string | number,
) {
  const {
    data: deptTreeData,
    isLoading: deptLoading,
    refetch: refetchDeptTree,
  } = trpc.manage.departmentTreeRouter.useQuery();

  // 获取公司列表（第一层级）
  const companyOptions: DepartmentOption[] = useMemo(() => {
    return ((deptTreeData as DepartmentTreeNode[]) || []).map((c) => ({
      id: c.id,
      name: c.name,
    }));
  }, [deptTreeData]);

  // 获取当前公司下部门（第二层级）
  const departmentOptions: DepartmentOption[] = useMemo(() => {
    if (!selectedCompanyId || !deptTreeData) return [];
    const company = (deptTreeData as DepartmentTreeNode[]).find(
      (c) => c.id === Number(selectedCompanyId),
    );
    return (
      company?.children?.map((dep) => ({
        id: dep.id,
        name: dep.name,
      })) || []
    );
  }, [selectedCompanyId, deptTreeData]);

  // 获取当前部门下团队（第三层级）
  const teamOptions: DepartmentOption[] = useMemo(() => {
    if (!selectedCompanyId || !selectedDeptId || !deptTreeData) return [];
    const company = (deptTreeData as DepartmentTreeNode[]).find(
      (c) => c.id === Number(selectedCompanyId),
    );
    const department = company?.children?.find((dep) => dep.id === Number(selectedDeptId));
    return (
      department?.children?.map((team) => ({
        id: team.id,
        name: team.name,
      })) || []
    );
  }, [selectedCompanyId, selectedDeptId, deptTreeData]);

  return {
    deptTreeData: (deptTreeData as DepartmentTreeNode[]) || [],
    deptLoading,
    refetchDeptTree,
    companyOptions,
    departmentOptions,
    teamOptions,
  };
}
