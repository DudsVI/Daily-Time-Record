import { prisma } from "../lib/prisma.js";
import type {
  StudentCreateInput,
  StudentUpdateInput,
} from "../schemas/student.schema.js";
import { AppError } from "../utils/app-error.js";

export const studentService = {
  create(input: StudentCreateInput, userId: string) {
    return prisma.student.create({
      data: {
        ...input,
        userId,
      },
    });
  },

  findMany(userId: string) {
    return prisma.student.findMany({
      where: { userId },
      orderBy: {
        createdAt: "desc",
      },
    });
  },

  async findById(id: string, userId: string) {
    const student = await prisma.student.findFirst({
      where: { id, userId },
    });

    if (!student) {
      throw new AppError(404, "Student not found");
    }

    return student;
  },

  async update(
    id: string,
    userId: string,
    input: StudentUpdateInput,
  ) {
    const current = await prisma.student.findFirst({
      where: { id, userId },
    });

    if (!current) {
      throw new AppError(404, "Student not found");
    }

    return prisma.student.update({
      where: { id },
      data: input,
    });
  },

  async delete(id: string, userId: string) {
    const current = await prisma.student.findFirst({
      where: { id, userId },
    });

    if (!current) {
      throw new AppError(404, "Student not found");
    }

    return prisma.student.delete({
      where: { id },
    });
  },
};
