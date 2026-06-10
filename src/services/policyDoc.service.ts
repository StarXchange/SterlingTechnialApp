// @ts-nocheck
// services/policyDoc.service.ts
import { SERVER_URL } from '../utils/constants';

const API_BASE = `${SERVER_URL}/PolicyDoc`;

const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Accept': '*/*',
    'Content-Type': 'application/json',
    ...(token && { 'Authorization': `Bearer ${token}` }),
  };
};

export interface PolicyDocListItem {
  id: number;
  policyNo: string;
  endorsementNo: string;
  optionType: string;
  entryDate: string;
  submittedBy: string;
  submittedOn: string;
  modifiedBy: string;
  modifiedOn: string;
  active: number;
}

export interface PolicyDocDetail {
  id: number;
  policyNo: string;
  wordDocumentBase64: string;
  htmlContent: string;
  optionType: string;
  savedOn: string;
  success: boolean;
  message: string;
}

export interface GetTemplateResponse {
  policyNo: string;
  subRiskID: string;
  wordDocumentBase64: string;
  htmlContent: string;
  placeholders: any;
  templateFileName: string;
  success: boolean;
  message: string;
}

class PolicyDocService {
  /** GET /api/PolicyDoc/{policyNo}/template — returns the template */
  async getTemplate(policyNo: string): Promise<GetTemplateResponse> {
    const url = `${API_BASE}/${encodeURIComponent(policyNo)}/template`;
    const response = await fetch(url, { headers: getAuthHeaders() });
    if (!response.ok) throw new Error(`Failed to load template: ${response.status}`);
    return await response.json();
  }

  /** POST /api/PolicyDoc/{policyNo}/doc — save DOCX */
  async saveDoc(
    policyNo: string,
    htmlContent: string,
    wordDocumentBase64?: string | null,
    optionType = 'POLICY_DOC'
  ): Promise<void> {
    const url = `${API_BASE}/${encodeURIComponent(policyNo)}/doc`;

    let submittedBy = 'Unknown';
    try {
      const raw = localStorage.getItem('user') || localStorage.getItem('userInfo') || localStorage.getItem('currentUser');
      if (raw) {
        const parsed = JSON.parse(raw);
        submittedBy = parsed.username ?? parsed.userName ?? parsed.email ?? parsed.name ?? submittedBy;
      }
    } catch { /* ignore */ }

    const body = {
      policyNo,
      endorsementNo: policyNo, // As requested
      htmlContent,
      wordDocumentBase64: wordDocumentBase64 || null,
      optionType,
      submittedBy,
    };

    const response = await fetch(url, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw new Error(`Failed to save document: ${response.status} ${errText}`);
    }
    const data = await response.json();
    if (data && !data.success && data.message) {
      throw new Error(data.message);
    }
  }

  /** GET /api/PolicyDoc/{policyNo}/docs — list all saved docs */
  async listDocs(policyNo: string): Promise<PolicyDocListItem[]> {
    const url = `${API_BASE}/${encodeURIComponent(policyNo)}/docs`;
    const response = await fetch(url, { headers: getAuthHeaders() });
    if (!response.ok) throw new Error(`Failed to list docs: ${response.status}`);
    return response.json();
  }

  /** GET /api/PolicyDoc/docs/{id} — full doc */
  async getDocById(id: number): Promise<PolicyDocDetail> {
    const url = `${API_BASE}/docs/${id}`;
    const response = await fetch(url, { headers: getAuthHeaders() });
    if (!response.ok) throw new Error(`Failed to get doc ${id}: ${response.status}`);
    return await response.json();
  }

  /** GET /api/PolicyDoc/docs/{id}/edit — get html for editing */
  async getDocForEdit(id: number): Promise<PolicyDocDetail> {
    const url = `${API_BASE}/docs/${id}/edit`;
    const response = await fetch(url, { headers: getAuthHeaders() });
    if (!response.ok) throw new Error(`Failed to get doc for edit ${id}: ${response.status}`);
    return await response.json();
  }

  /** POST /api/PolicyDoc/docs/{id}/update-html — update HTML of a saved document */
  async updateDocHtml(id: number, htmlContent: string): Promise<void> {
    const url = `${API_BASE}/docs/${id}/update-html`;

    let modifiedBy = 'SYSTEM';
    try {
      const raw = localStorage.getItem('user') || localStorage.getItem('userInfo') || localStorage.getItem('currentUser');
      if (raw) {
        const parsed = JSON.parse(raw);
        modifiedBy = parsed.username ?? parsed.userName ?? parsed.email ?? parsed.name ?? modifiedBy;
      }
    } catch { /* ignore */ }

    const body = {
      htmlContent,
      modifiedBy,
    };

    const response = await fetch(url, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw new Error(`Failed to update document: ${response.status} ${errText}`);
    }
    const data = await response.json();
    if (data && !data.success && data.message) {
      throw new Error(data.message);
    }
  }

  /** GET /api/PolicyDoc/docs/{id}/download — triggers DOCX file download */
  async downloadDoc(id: number, fileName?: string): Promise<void> {
    const url = `${API_BASE}/docs/${id}/download`;
    const token = localStorage.getItem('token');
    const headers: HeadersInit = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const response = await fetch(url, { headers });
    if (!response.ok) throw new Error(`Download failed: ${response.status}`);

    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objectUrl;
    a.download = fileName || `policy-doc-${id}.docx`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(objectUrl);
  }
}

export const policyDocService = new PolicyDocService();
