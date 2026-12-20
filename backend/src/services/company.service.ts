import { prisma } from "../lib/prisma.js";
import type {
  CompanyCreateInput,
  CompanyUpdateInput,
} from "../schemas/company.schema.js";
import { AppError } from "../utils/app-error.js";

export const companyService = {
  async create(input: CompanyCreateInput, userId: string) {
    const student = await prisma.student.findUnique({
      where: { userId },
    });

    if (!student) {
      throw new AppError(404, "Student profile not found");
    }

    return prisma.company.create({
      data: {
        companyName: input.companyName,
        department: input.department,
        supervisorName: input.supervisorName,
        studentId: student.id,
        userId,
      },
    });
  },

  async findByStudentId(studentId: string, userId: string) {
    const company = await prisma.company.findFirst({
      where: { studentId, userId },
    });

    if (!company) {
      throw new AppError(404, "Company information not found");
    }

    return company;
  },

  async update(
    studentId: string,
    userId: string,
    input: CompanyUpdateInput,
  ) {
    const current = await prisma.company.findFirst({
      where: { studentId, userId },
    });

    if (!current) {
      throw new AppError(404, "Company information not found");
    }

    return prisma.company.update({
      where: { id: current.id },
      data: input,
    });
  },

  async delete(studentId: string, userId: string) {
    const current = await prisma.company.findFirst({
      where: { studentId, userId },
    });

    if (!current) {
      throw new AppError(404, "Company information not found");
    }

    return prisma.company.delete({
      where: { id: current.id },
    });
  },
};
