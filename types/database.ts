/**
 * TypeScript definitions matching supabase/migrations/001_init.sql.
 * Generated manually from the SQL schema; keep in sync with future migrations.
 * (No price, cart, payment, or delivery columns exist per business rules.)
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRole = "owner" | "staff";
export type ProductCategory = "laptop" | "desktop_pc" | "led_tv" | "monitor";
export type LeadType =
  | "enquiry"
  | "hold"
  | "visit"
  | "exchange"
  | "bulk"
  | "service"
  | "stock_alert";
export type LeadStatus = "new" | "contacted" | "visit" | "bought" | "closed";

export interface Database {
  public: {
    Tables: {
      branches: {
        Row: {
          id: string;
          name: string;
          address: string;
          phone: string | null;
          map_url: string | null;
          timings: string | null;
        };
        Insert: {
          id?: string;
          name: string;
          address: string;
          phone?: string | null;
          map_url?: string | null;
          timings?: string | null;
        };
        Update: {
          id?: string;
          name?: string;
          address?: string;
          phone?: string | null;
          map_url?: string | null;
          timings?: string | null;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          full_name: string | null;
          role: UserRole;
          is_disabled: boolean;
        };
        Insert: {
          id: string;
          full_name?: string | null;
          role?: UserRole;
          is_disabled?: boolean;
        };
        Update: {
          id?: string;
          full_name?: string | null;
          role?: UserRole;
          is_disabled?: boolean;
        };
        Relationships: [];
      };
      laptops: {
        Row: {
          id: string;
          product_category: ProductCategory;
          extra_specs: Json;
          slug: string;
          brand: string;
          model: string;
          processor: string | null;
          ram_gb: number | null;
          storage_gb: number | null;
          storage_type: string | null;
          screen_inch: number | null;
          graphics: string | null;
          os: string | null;
          battery: string | null;
          weight_kg: number | null;
          color: string | null;
          warranty: string | null;
          description: string | null;
          use_tags: string[];
          is_coming_soon: boolean;
          is_published: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          product_category?: ProductCategory;
          extra_specs?: Json;
          slug: string;
          brand: string;
          model: string;
          processor?: string | null;
          ram_gb?: number | null;
          storage_gb?: number | null;
          storage_type?: string | null;
          screen_inch?: number | null;
          graphics?: string | null;
          os?: string | null;
          battery?: string | null;
          weight_kg?: number | null;
          color?: string | null;
          warranty?: string | null;
          description?: string | null;
          use_tags?: string[];
          is_coming_soon?: boolean;
          is_published?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          product_category?: ProductCategory;
          extra_specs?: Json;
          slug?: string;
          brand?: string;
          model?: string;
          processor?: string | null;
          ram_gb?: number | null;
          storage_gb?: number | null;
          storage_type?: string | null;
          screen_inch?: number | null;
          graphics?: string | null;
          os?: string | null;
          battery?: string | null;
          weight_kg?: number | null;
          color?: string | null;
          warranty?: string | null;
          description?: string | null;
          use_tags?: string[];
          is_coming_soon?: boolean;
          is_published?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      laptop_photos: {
        Row: {
          id: string;
          laptop_id: string;
          path: string;
          is_main: boolean;
          sort_order: number;
        };
        Insert: {
          id?: string;
          laptop_id: string;
          path: string;
          is_main?: boolean;
          sort_order?: number;
        };
        Update: {
          id?: string;
          laptop_id?: string;
          path?: string;
          is_main?: boolean;
          sort_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: "laptop_photos_laptop_id_fkey";
            columns: ["laptop_id"];
            isOneToOne: false;
            referencedRelation: "laptops";
            referencedColumns: ["id"];
          },
        ];
      };
      laptop_stock: {
        Row: {
          laptop_id: string;
          branch_id: string;
          quantity: number;
        };
        Insert: {
          laptop_id: string;
          branch_id: string;
          quantity?: number;
        };
        Update: {
          laptop_id?: string;
          branch_id?: string;
          quantity?: number;
        };
        Relationships: [
          {
            foreignKeyName: "laptop_stock_laptop_id_fkey";
            columns: ["laptop_id"];
            isOneToOne: false;
            referencedRelation: "laptops";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "laptop_stock_branch_id_fkey";
            columns: ["branch_id"];
            isOneToOne: false;
            referencedRelation: "branches";
            referencedColumns: ["id"];
          },
        ];
      };
      laptop_units: {
        Row: {
          id: string;
          laptop_id: string;
          branch_id: string | null;
          serial_no: string;
          sold_at: string | null;
          warranty_until: string | null;
        };
        Insert: {
          id?: string;
          laptop_id: string;
          branch_id?: string | null;
          serial_no: string;
          sold_at?: string | null;
          warranty_until?: string | null;
        };
        Update: {
          id?: string;
          laptop_id?: string;
          branch_id?: string | null;
          serial_no?: string;
          sold_at?: string | null;
          warranty_until?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "laptop_units_laptop_id_fkey";
            columns: ["laptop_id"];
            isOneToOne: false;
            referencedRelation: "laptops";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "laptop_units_branch_id_fkey";
            columns: ["branch_id"];
            isOneToOne: false;
            referencedRelation: "branches";
            referencedColumns: ["id"];
          },
        ];
      };
      leads: {
        Row: {
          id: string;
          type: LeadType;
          status: LeadStatus;
          name: string;
          phone: string;
          laptop_id: string | null;
          branch_id: string | null;
          budget: string | null;
          message: string | null;
          details: Json;
          visit_at: string | null;
          hold_expires_at: string | null;
          follow_up_on: string | null;
          staff_note: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          type: LeadType;
          status?: LeadStatus;
          name: string;
          phone: string;
          laptop_id?: string | null;
          branch_id?: string | null;
          budget?: string | null;
          message?: string | null;
          details?: Json;
          visit_at?: string | null;
          hold_expires_at?: string | null;
          follow_up_on?: string | null;
          staff_note?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          type?: LeadType;
          status?: LeadStatus;
          name?: string;
          phone?: string;
          laptop_id?: string | null;
          branch_id?: string | null;
          budget?: string | null;
          message?: string | null;
          details?: Json;
          visit_at?: string | null;
          hold_expires_at?: string | null;
          follow_up_on?: string | null;
          staff_note?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "leads_laptop_id_fkey";
            columns: ["laptop_id"];
            isOneToOne: false;
            referencedRelation: "laptops";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "leads_branch_id_fkey";
            columns: ["branch_id"];
            isOneToOne: false;
            referencedRelation: "branches";
            referencedColumns: ["id"];
          },
        ];
      };
      reviews: {
        Row: {
          id: string;
          laptop_id: string | null;
          name: string;
          rating: number;
          body: string | null;
          is_approved: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          laptop_id?: string | null;
          name: string;
          rating: number;
          body?: string | null;
          is_approved?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          laptop_id?: string | null;
          name?: string;
          rating?: number;
          body?: string | null;
          is_approved?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reviews_laptop_id_fkey";
            columns: ["laptop_id"];
            isOneToOne: false;
            referencedRelation: "laptops";
            referencedColumns: ["id"];
          },
        ];
      };
      banners: {
        Row: {
          id: string;
          image_path: string;
          title: string;
          link: string | null;
          sort_order: number;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          image_path: string;
          title: string;
          link?: string | null;
          sort_order?: number;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          image_path?: string;
          title?: string;
          link?: string | null;
          sort_order?: number;
          is_active?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      is_staff: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      is_owner: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      create_hold: {
        Args: {
          p_name: string;
          p_phone: string;
          p_laptop: string;
          p_branch: string;
        };
        Returns: string;
      };
      mark_unit_sold: {
        Args: {
          p_unit_id: string;
        };
        Returns: Array<{
          unit_id: string;
          laptop_id: string;
          branch_id: string;
          sold_at: string;
          new_quantity: number;
        }>;
      };
      get_public_laptop_availability: {
        Args: {
          p_laptop_ids?: string[] | null;
        };
        Returns: Array<{
          laptop_id: string;
          branch_id: string | null;
          is_available: boolean;
        }>;
      };
    };
    Enums: {
      user_role: UserRole;
      lead_type: LeadType;
      lead_status: LeadStatus;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
}

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
export type TablesInsert<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Insert"];
export type TablesUpdate<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Update"];

export type Branch = Tables<"branches">;
export type Profile = Tables<"profiles">;
export type Laptop = Tables<"laptops">;
export type LaptopPhoto = Tables<"laptop_photos">;
export type LaptopStock = Tables<"laptop_stock">;
export type LaptopUnit = Tables<"laptop_units">;
export type Lead = Tables<"leads">;
export type Review = Tables<"reviews">;
export type Banner = Tables<"banners">;
