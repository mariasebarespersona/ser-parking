export type Rec = {
    id?: string | number;
    name?: string;
    score?: number;
    distance_m?: number;
    reason?: string;
    lat?: number;
    lng?: number;
    // fallback bag:
    [k: string]: any;
  };
  
  export type ApiResponse = {
    recommendations?: Rec[];
    error?: string;
    body?: string;
    status?: number;
  };
  