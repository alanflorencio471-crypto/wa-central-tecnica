export type AppRole = 'admin' | 'technician';
export type UserStatus = 'active' | 'blocked';
export type DocProcessingStatus = 'pending' | 'processing' | 'completed' | 'error';

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  crea_cft: string | null;
  specialty: string | null;
  status: UserStatus;
  ai_daily_limit: number;
  last_login_at: string | null;
  created_at: string;
  role?: AppRole;
}

export interface Manufacturer {
  id: string;
  name: string;
  slug: string;
  country: string | null;
  support_phone: string | null;
  website: string | null;
  active: boolean;
}

export interface EquipmentType {
  id: string;
  name: string;
  slug: string;
  application_scope: string;
  description: string | null;
}

export interface EquipmentModel {
  id: string;
  manufacturer_id: string;
  equipment_type_id: string;
  line_name: string | null;
  model_code: string;
  indoor_unit_code: string | null;
  outdoor_unit_code: string | null;
  capacity_btu: number | null;
  technology: string;
  refrigerant_type: string | null;
  voltage: string | null;
  category: string;
  technical_notes: string | null;
  source_reference: string | null;
  active: boolean;
  manufacturers?: { name: string; slug: string };
  equipment_types?: { name: string };
}

export interface TechnicalDocument {
  id: string;
  manufacturer_id: string;
  equipment_model_id: string | null;
  name: string;
  category: string;
  document_type: string;
  related_models_text: string | null;
  version: string | null;
  publication_date: string | null;
  origin_source: string;
  description: string | null;
  storage_path: string;
  file_name: string;
  file_size_bytes: number;
  mime_type: string;
  total_pages: number;
  processing_status: DocProcessingStatus;
  processing_error: string | null;
  allow_download: boolean;
  is_active: boolean;
  created_at: string;
  manufacturers?: { name: string };
  equipment_models?: { model_code: string } | null;
}

export interface ErrorCodeRecord {
  id: string;
  manufacturer_id: string;
  equipment_model_id: string | null;
  compatible_line: string;
  code: string;
  title: string;
  description: string;
  possible_causes: string[];
  diagnostic_procedure: string;
  recommended_tests: string;
  possible_solutions: string;
  safety_warning: string | null;
  document_reference: string;
  document_id: string | null;
  page_reference: string | null;
  technical_notes: string | null;
  manufacturers?: { name: string };
  equipment_models?: { model_code: string } | null;
}

export interface TechnicalProcedure {
  id: string;
  manufacturer_id: string | null;
  equipment_model_id: string | null;
  title: string;
  category: string;
  description: string;
  compatible_equipments: string;
  required_tools: string[];
  required_materials: string[];
  ppe_required: string[];
  difficulty: 'basico' | 'intermediario' | 'avancado' | 'especializado';
  estimated_minutes: number | null;
  safety_alerts: string;
  final_tests: string;
  technical_references: string;
  document_id: string | null;
  is_published: boolean;
  manufacturers?: { name: string } | null;
  procedure_steps?: ProcedureStep[];
}

export interface ProcedureStep {
  id: string;
  procedure_id: string;
  step_number: number;
  title: string;
  instruction: string;
  warning_note: string | null;
  image_url: string | null;
  diagram_url: string | null;
}

export interface CitationItem {
  document_id: string;
  document_name: string;
  manufacturer_name: string;
  model_code: string | null;
  page_number: number;
  section_heading: string | null;
  similarity?: number;
}
