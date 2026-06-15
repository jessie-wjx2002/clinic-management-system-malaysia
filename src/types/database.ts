export type Role = 'doctor' | 'staff';
export type PatientType = 'CASH' | 'PANEL';
export type RelationshipType = 'SELF' | 'WIFE' | 'CHILD';
export type ConsultationStatus = 'DRAFT' | 'COMPLETED' | 'DISPENSED';
export type InvoiceType = 'CASH' | 'CORPORATE';
export type PaymentStatus = 'PAID' | 'PENDING';

export interface UserProfile {
  id: string;
  auth_user_id: string;
  full_name: string;
  username: string;
  role: Role;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Patient {
  id: string;
  ic_number: string;
  full_name: string;
  phone: string | null;
  address: string | null;
  date_of_birth: string | null;
  gender: string | null;
  patient_type: PatientType;
  company_name: string | null;
  employee_ic: string | null;
  relationship: RelationshipType | null;
  created_by_user_id: string | null;
  updated_by_user_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface Consultation {
  id: string;
  patient_id: string;
  doctor_id: string;
  consultation_date: string;
  diagnosis: string | null;
  notes: string | null;
  status: ConsultationStatus;
  created_by_user_id: string | null;
  updated_by_user_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface Medicine {
  id: string;
  medicine_name: string;
  unit_name: string;
  minimum_stock_level: number;
  active: boolean;
  created_by_user_id: string | null;
  created_at: string;
}

export interface MedicineBatch {
  id: string;
  medicine_id: string;
  batch_number: string;
  expiry_date: string;
  quantity_received: number;
  quantity_remaining: number;
  date_received: string;
  received_by_user_id: string;
  created_at: string;
}

export interface Prescription {
  id: string;
  consultation_id: string;
  medicine_id: string;
  quantity_prescribed: number;
  created_by_user_id: string | null;
  created_at: string;
}

export interface Invoice {
  id: string;
  patient_id: string;
  consultation_id: string;
  invoice_number: string;
  consultation_fee: number;
  medicine_total: number;
  other_charges: number;
  grand_total: number;
  invoice_type: InvoiceType;
  payment_status: PaymentStatus;
  created_by_user_id: string | null;
  created_at: string;
}

export interface InvoiceItem {
  id: string;
  invoice_id: string;
  item_name: string;
  quantity: number;
  unit_price: number;
  line_total: number;
  created_at: string;
}

export interface StockSummary {
  id: string;
  medicine_name: string;
  unit_name: string;
  minimum_stock_level: number;
  active: boolean;
  total_stock: number;
  expired_stock: number;
  nearest_expiry: string | null;
  expiring_soon_stock: number;
}

type Table<Row> = {
  Row: Row;
  Insert: Partial<Row>;
  Update: Partial<Row>;
  Relationships: [];
};

export interface Database {
  public: {
    Tables: {
      user_profiles: Table<UserProfile>;
      patients: Table<Patient>;
      consultations: Table<Consultation>;
      medicines: Table<Medicine>;
      medicine_batches: Table<MedicineBatch>;
      prescriptions: Table<Prescription>;
      invoices: Table<Invoice>;
      invoice_items: Table<InvoiceItem>;
    };
    Views: {
      medicine_stock_summary: {
        Row: StockSummary;
        Relationships: [];
      };
    };
    Functions: {
      receive_stock: {
        Args: { p_medicine_id: string; p_batch_number: string; p_expiry_date: string; p_quantity: number };
        Returns: string;
      };
      dispense_consultation: {
        Args: { p_consultation_id: string; p_consultation_fee?: number; p_other_charges?: number };
        Returns: string;
      };
    };
  };
}
