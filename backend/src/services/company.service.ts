import { prisma } from "../lib/prisma.js";
import type {
  CompanyCreateInput,
  CompanyUpdateInput,
} from "../schemas/company.schema.js";
import { AppError } from "../utils/app-error.js";

export const companyService = {
  create(input: CompanyCreateInput) {
    return prisma.company.create({
      data: input,
    });
  },

  async findByStudentId(studentId: string) {
    const company = await prisma.company.findUnique({
      where: { studentId },
    });

    if (!company) {
      throw new AppError(404, "Company information not found");
    }

    return company;
  },

  update(studentId: string, input: CompanyUpdateInput) {
    return prisma.company.update({
      where: { studentId },
      data: input,
    });
  },

  delete(studentId: string) {
    return prisma.company.delete({
      where: { studentId },
    });
  },
};
