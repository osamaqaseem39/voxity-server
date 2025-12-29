import { Document, Types } from 'mongoose';
export type UserRole = 'admin' | 'manager' | 'employee';
export type ClientStatus = 'active' | 'inactive' | 'prospect';
export type ProjectStatus = 'planning' | 'in-progress' | 'completed' | 'on-hold';
export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskStatus = 'todo' | 'in-progress' | 'review' | 'done';
export type InvoiceStatus = 'pending' | 'paid' | 'overdue';
export interface IUser extends Document {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    phone?: string;
    designation?: string;
    isActive: boolean;
    createdAt: Date;
    comparePassword(candidatePassword: string): Promise<boolean>;
}
export interface IClient extends Document {
    companyName: string;
    contactPerson: string;
    email: string;
    phone?: string;
    address?: string;
    industry?: string;
    status: ClientStatus;
    createdBy: Types.ObjectId;
    createdAt: Date;
}
export interface IProject extends Document {
    projectName: string;
    description?: string;
    client: Types.ObjectId;
    projectManager?: Types.ObjectId;
    teamMembers: Types.ObjectId[];
    status: ProjectStatus;
    startDate?: Date;
    endDate?: Date;
    budget?: number;
    createdAt: Date;
}
export interface ITask extends Document {
    title: string;
    description?: string;
    project: Types.ObjectId;
    assignedTo?: Types.ObjectId;
    priority: TaskPriority;
    status: TaskStatus;
    dueDate?: Date;
    estimatedHours?: number;
    actualHours?: number;
    createdAt: Date;
}
export interface ITimeLog extends Document {
    task: Types.ObjectId;
    user: Types.ObjectId;
    hoursWorked: number;
    workDate: Date;
    description?: string;
}
export interface IComment extends Document {
    message: string;
    task?: Types.ObjectId;
    project?: Types.ObjectId;
    user: Types.ObjectId;
    createdAt: Date;
}
export interface IFile extends Document {
    fileName: string;
    fileUrl: string;
    project?: Types.ObjectId;
    task?: Types.ObjectId;
    uploadedBy: Types.ObjectId;
    uploadedAt: Date;
}
export interface IInvoice extends Document {
    invoiceNumber: string;
    client: Types.ObjectId;
    project?: Types.ObjectId;
    amount: number;
    status: InvoiceStatus;
    dueDate?: Date;
    issuedDate: Date;
    items?: Array<{
        description?: string;
        quantity?: number;
        rate?: number;
        amount?: number;
    }>;
}
export type AuthRequest = Express.Request;
//# sourceMappingURL=index.d.ts.map