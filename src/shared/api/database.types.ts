
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "action_scopes": {
                  Row: {
                    "action": string,"role_kinds": (string)[],"scope": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"role_kinds"?: (string)[],"scope": string
                  }
                  Update: {
                    "action"?: string,"role_kinds"?: (string)[],"scope"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "action_scopes_action_fkey"
      columns: ["action"]
isOneToOne: false
      referencedRelation: "actions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "action_scopes_scope_fkey"
      columns: ["scope"]
isOneToOne: false
      referencedRelation: "scopes"
      referencedColumns: ["id"]
    }
                  ]
                },"actions": {
                  Row: {
                    "id": string,"is_read_only": boolean,"label": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id": string,"is_read_only"?: boolean,"label": string
                  }
                  Update: {
                    "id"?: string,"is_read_only"?: boolean,"label"?: string
                  }
                  Relationships: [
                    
                  ]
                },"closed_month_bands": {
                  Row: {
                    "course_id": string,"kind": string,"label": string,"max_score": number,"min_score": number,"month": string,"tenant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "course_id": string,"kind": string,"label": string,"max_score": number,"min_score": number,"month": string,"tenant_id": string
                  }
                  Update: {
                    "course_id"?: string,"kind"?: string,"label"?: string,"max_score"?: number,"min_score"?: number,"month"?: string,"tenant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "closed_month_bands_course_id_month_fkey"
      columns: ["course_id","month"]
isOneToOne: false
      referencedRelation: "closed_months"
      referencedColumns: ["course_id","month"]
    },{
      foreignKeyName: "closed_month_bands_tenant_id_course_id_fkey"
      columns: ["tenant_id","course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["tenant_id","id"]
    }
                  ]
                },"closed_months": {
                  Row: {
                    "closed_at": string,"closed_by": string | null,"course_id": string,"month": string,"tenant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "closed_at"?: string,"closed_by"?: string | null,"course_id": string,"month": string,"tenant_id": string
                  }
                  Update: {
                    "closed_at"?: string,"closed_by"?: string | null,"course_id"?: string,"month"?: string,"tenant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "closed_months_tenant_id_course_id_fkey"
      columns: ["tenant_id","course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["tenant_id","id"]
    }
                  ]
                },"course_members": {
                  Row: {
                    "course_id": string,"created_at": string,"member_id": string,"removed_at": string | null,"tenant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "course_id": string,"created_at"?: string,"member_id": string,"removed_at"?: string | null,"tenant_id": string
                  }
                  Update: {
                    "course_id"?: string,"created_at"?: string,"member_id"?: string,"removed_at"?: string | null,"tenant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "course_members_tenant_id_course_id_fkey"
      columns: ["tenant_id","course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["tenant_id","id"]
    },{
      foreignKeyName: "course_members_tenant_id_member_id_fkey"
      columns: ["tenant_id","member_id"]
isOneToOne: false
      referencedRelation: "school_members"
      referencedColumns: ["tenant_id","id"]
    }
                  ]
                },"courses": {
                  Row: {
                    "archived_at": string | null,"created_at": string,"ends_on": string,"id": string,"name": string,"starts_on": string,"tenant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"created_at"?: string,"ends_on": string,"id"?: string,"name": string,"starts_on": string,"tenant_id": string
                  }
                  Update: {
                    "archived_at"?: string | null,"created_at"?: string,"ends_on"?: string,"id"?: string,"name"?: string,"starts_on"?: string,"tenant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "courses_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"grade_history": {
                  Row: {
                    "changed_at": string,"changed_by": string | null,"course_id": string,"id": number,"lesson_id": string,"member_id": string,"new_score": number | null,"old_score": number | null,"reason": string | null,"tenant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "changed_at"?: string,"changed_by"?: string | null,"course_id": string,"id"?: never,"lesson_id": string,"member_id": string,"new_score"?: number | null,"old_score"?: number | null,"reason"?: string | null,"tenant_id": string
                  }
                  Update: {
                    "changed_at"?: string,"changed_by"?: string | null,"course_id"?: string,"id"?: never,"lesson_id"?: string,"member_id"?: string,"new_score"?: number | null,"old_score"?: number | null,"reason"?: string | null,"tenant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "grade_history_tenant_id_course_id_fkey"
      columns: ["tenant_id","course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["tenant_id","id"]
    }
                  ]
                },"grades": {
                  Row: {
                    "course_id": string,"lesson_id": string,"member_id": string,"score": number,"tenant_id": string,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "course_id": string,"lesson_id": string,"member_id": string,"score": number,"tenant_id": string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "course_id"?: string,"lesson_id"?: string,"member_id"?: string,"score"?: number,"tenant_id"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "grades_course_id_lesson_id_fkey"
      columns: ["course_id","lesson_id"]
isOneToOne: false
      referencedRelation: "lessons"
      referencedColumns: ["course_id","id"]
    },{
      foreignKeyName: "grades_course_id_member_id_fkey"
      columns: ["course_id","member_id"]
isOneToOne: false
      referencedRelation: "course_members"
      referencedColumns: ["course_id","member_id"]
    },{
      foreignKeyName: "grades_tenant_id_course_id_fkey"
      columns: ["tenant_id","course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["tenant_id","id"]
    }
                  ]
                },"invites": {
                  Row: {
                    "expires_at": string,"member_id": string,"token_hash": string
                  }
                  ComputedFields: never
                  Insert: {
                    "expires_at"?: string,"member_id": string,"token_hash": string
                  }
                  Update: {
                    "expires_at"?: string,"member_id"?: string,"token_hash"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "invites_member_id_fkey"
      columns: ["member_id"]
isOneToOne: true
      referencedRelation: "school_members"
      referencedColumns: ["id"]
    }
                  ]
                },"lessons": {
                  Row: {
                    "course_id": string,"created_at": string,"id": string,"lesson_date": string,"tenant_id": string,"topic": string | null,"weight": number
                  }
                  ComputedFields: never
                  Insert: {
                    "course_id": string,"created_at"?: string,"id"?: string,"lesson_date": string,"tenant_id": string,"topic"?: string | null,"weight"?: number
                  }
                  Update: {
                    "course_id"?: string,"created_at"?: string,"id"?: string,"lesson_date"?: string,"tenant_id"?: string,"topic"?: string | null,"weight"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "lessons_tenant_id_course_id_fkey"
      columns: ["tenant_id","course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["tenant_id","id"]
    }
                  ]
                },"month_outcomes": {
                  Row: {
                    "course_id": string,"member_id": string,"min_score": number | null,"month": string,"tenant_id": string,"total": number | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "course_id": string,"member_id": string,"min_score"?: number | null,"month": string,"tenant_id": string,"total"?: number | null,"updated_at"?: string
                  }
                  Update: {
                    "course_id"?: string,"member_id"?: string,"min_score"?: number | null,"month"?: string,"tenant_id"?: string,"total"?: number | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "month_outcomes_course_id_member_id_fkey"
      columns: ["course_id","member_id"]
isOneToOne: false
      referencedRelation: "course_members"
      referencedColumns: ["course_id","member_id"]
    },{
      foreignKeyName: "month_outcomes_course_id_month_min_score_fkey"
      columns: ["course_id","month","min_score"]
isOneToOne: false
      referencedRelation: "closed_month_bands"
      referencedColumns: ["course_id","month","min_score"]
    },{
      foreignKeyName: "month_outcomes_tenant_id_course_id_fkey"
      columns: ["tenant_id","course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["tenant_id","id"]
    }
                  ]
                },"permission_ceilings": {
                  Row: {
                    "action": string,"max_scope": string,"role_kind": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"max_scope": string,"role_kind": string
                  }
                  Update: {
                    "action"?: string,"max_scope"?: string,"role_kind"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "permission_ceilings_action_fkey"
      columns: ["action"]
isOneToOne: false
      referencedRelation: "actions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "permission_ceilings_action_scope_fkey"
      columns: ["action","max_scope"]
isOneToOne: false
      referencedRelation: "action_scopes"
      referencedColumns: ["action","scope"]
    },{
      foreignKeyName: "permission_ceilings_max_scope_fkey"
      columns: ["max_scope"]
isOneToOne: false
      referencedRelation: "scopes"
      referencedColumns: ["id"]
    }
                  ]
                },"platform_admins": {
                  Row: {
                    "granted_at": string,"granted_by": string | null,"id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "granted_at"?: string,"granted_by"?: string | null,"id": string
                  }
                  Update: {
                    "granted_at"?: string,"granted_by"?: string | null,"id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"first_name": string | null,"id": string,"last_name": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"first_name"?: string | null,"id": string,"last_name"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"first_name"?: string | null,"id"?: string,"last_name"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"role_permissions": {
                  Row: {
                    "action": string,"role_id": number,"scope": string,"tenant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"role_id": number,"scope": string,"tenant_id": string
                  }
                  Update: {
                    "action"?: string,"role_id"?: number,"scope"?: string,"tenant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "role_permissions_action_scope_fkey"
      columns: ["action","scope"]
isOneToOne: false
      referencedRelation: "action_scopes"
      referencedColumns: ["action","scope"]
    },{
      foreignKeyName: "role_permissions_role_id_fkey"
      columns: ["role_id"]
isOneToOne: false
      referencedRelation: "roles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "role_permissions_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"roles": {
                  Row: {
                    "created_at": string,"id": number,"kind": string,"name": string,"tenant_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: number,"kind": string,"name": string,"tenant_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"id"?: number,"kind"?: string,"name"?: string,"tenant_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "roles_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"school_applications": {
                  Row: {
                    "applicant_id": string,"courses": string,"created_at": string,"id": string,"notes": string | null,"rejection_reason": string | null,"reviewed_at": string | null,"reviewed_by": string | null,"school_name": string,"size": string,"status": string,"tenant_id": string | null,"website": string
                  }
                  ComputedFields: never
                  Insert: {
                    "applicant_id"?: string,"courses": string,"created_at"?: string,"id"?: string,"notes"?: string | null,"rejection_reason"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"school_name": string,"size": string,"status"?: string,"tenant_id"?: string | null,"website": string
                  }
                  Update: {
                    "applicant_id"?: string,"courses"?: string,"created_at"?: string,"id"?: string,"notes"?: string | null,"rejection_reason"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"school_name"?: string,"size"?: string,"status"?: string,"tenant_id"?: string | null,"website"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "school_applications_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"school_members": {
                  Row: {
                    "created_at": string,"email": string,"first_name": string,"id": string,"last_name": string,"removed_at": string | null,"role_id": number,"tenant_id": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string,"first_name": string,"id"?: string,"last_name": string,"removed_at"?: string | null,"role_id": number,"tenant_id": string,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"first_name"?: string,"id"?: string,"last_name"?: string,"removed_at"?: string | null,"role_id"?: number,"tenant_id"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "school_members_role_id_fkey"
      columns: ["role_id"]
isOneToOne: false
      referencedRelation: "roles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "school_members_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"scopes": {
                  Row: {
                    "id": string,"label": string,"rank": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id": string,"label": string,"rank": number
                  }
                  Update: {
                    "id"?: string,"label"?: string,"rank"?: number
                  }
                  Relationships: [
                    
                  ]
                },"tenants": {
                  Row: {
                    "created_at": string,"id": string,"name": string,"website": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string,"website": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string,"website"?: string
                  }
                  Relationships: [
                    
                  ]
                },"threshold_rules": {
                  Row: {
                    "course_id": string,"kind": string,"label": string,"max_score": number,"min_score": number,"tenant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "course_id": string,"kind": string,"label"?: string,"max_score": number,"min_score": number,"tenant_id": string
                  }
                  Update: {
                    "course_id"?: string,"kind"?: string,"label"?: string,"max_score"?: number,"min_score"?: number,"tenant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "threshold_rules_tenant_id_course_id_fkey"
      columns: ["tenant_id","course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["tenant_id","id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "approve_application":
{ Args: { "p_application_id": string }; Returns: string
                           },
"close_month":
{ Args: { "p_course_id": string,"p_month": string }; Returns: undefined
                           },
"correct_grade":
{ Args: { "p_lesson_id": string,"p_member_id": string,"p_reason": string,"p_score": number }; Returns: undefined
                           },
"course_summaries":
{ Args: Record<PropertyKey, never>; Returns: {
              "archived_at": string,"current_month": string,"current_month_avg": number,"current_month_closed": boolean,"ends_on": string,"id": string,"last_edit_at": string,"last_edit_by": string,"lesson_count": number,"name": string,"staff": (string)[],"starts_on": string,"student_count": number,"tenant_id": string
            }[]
                           },
"create_course":
{ Args: { "p_ends_on": string,"p_name": string,"p_starts_on": string,"p_tenant_id": string,"p_weekdays"?: (number)[] }; Returns: string
                           },
"grade_author":
{ Args: { "p_lesson_id": string,"p_member_id": string }; Returns: string
                           },
"has_permission":
{ Args: { "p_action": string,"p_course_id": string,"p_owner_member_id"?: string }; Returns: boolean
                           },
"is_course_member":
{ Args: { "p_course_id": string }; Returns: boolean
                           },
"is_month_closed":
{ Args: { "p_course_id": string,"p_day": string }; Returns: boolean
                           },
"is_platform_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_school_head":
{ Args: { "p_tenant_id": string }; Returns: boolean
                           },
"is_school_member":
{ Args: { "p_tenant_id": string }; Returns: boolean
                           },
"list_applications":
{ Args: Record<PropertyKey, never>; Returns: {
              "applicant_email": string,"applicant_name": string,"courses": string,"created_at": string,"id": string,"notes": string,"rejection_reason": string,"reviewed_at": string,"school_name": string,"size": string,"status": string,"website": string
            }[]
                           },
"refresh_month_outcome":
{ Args: { "p_course_id": string,"p_member_id": string,"p_month": string }; Returns: undefined
                           },
"reject_application":
{ Args: { "p_application_id": string,"p_reason": string }; Returns: undefined
                           },
"replace_threshold_rules":
{ Args: { "p_bands": Json,"p_course_id": string }; Returns: undefined
                           },
"save_grades":
{ Args: { "p_cells": Json,"p_course_id": string }; Returns: undefined
                           },
"save_role_permissions":
{ Args: { "p_cells": Json,"p_tenant_id": string }; Returns: undefined
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
