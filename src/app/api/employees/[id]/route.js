import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { deleteEmployeeById, getEmployeeById } from "@/lib/employees";

export async function GET(_request, context) {
  try {
    const { id } = await context.params;
    const employee = await getEmployeeById(id);

    if (!employee) {
      return NextResponse.json(
        { message: "Employee not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ employee });
  } catch (error) {
    console.error("Failed to load employee:", error);
    return NextResponse.json(
      { message: "Unable to load employee record." },
      { status: 500 }
    );
  }
}

export async function DELETE(_request, context) {
  try {
    const { id } = await context.params;
    const deleted = await deleteEmployeeById(id);

    if (!deleted) {
      return NextResponse.json(
        { message: "Employee not found." },
        { status: 404 }
      );
    }

    revalidatePath("/");
    revalidatePath("/register");
    revalidatePath("/employees");

    return NextResponse.json({
      message: "Employee record deleted.",
    });
  } catch (error) {
    console.error("Failed to delete employee:", error);
    return NextResponse.json(
      { message: "Unable to delete employee record." },
      { status: 500 }
    );
  }
}
