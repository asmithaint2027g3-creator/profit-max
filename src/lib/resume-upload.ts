// ProfitMachines Frontend Client - Secure 3-Step Resume Upload Lifecycle
// Workspace: D:\profit-vector--main\src\lib\resume-upload.ts

export interface ResumeUploadResult {
  success: boolean;
  ticket_id?: string;
  storage_path?: string;
  error?: string;
}

export async function uploadResumeFile(
  file: File,
  submissionId?: string
): Promise<ResumeUploadResult> {
  // 1. File size check (max 10MB)
  if (file.size > 10 * 1024 * 1024) {
    return {
      success: false,
      error: 'File exceeds 10MB limit. Please upload a smaller document.',
    };
  }

  // Normalize MIME type
  let mimeType = file.type;
  if (!mimeType) {
    if (file.name.endsWith('.pdf')) mimeType = 'application/pdf';
    else if (file.name.endsWith('.docx'))
      mimeType =
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    else if (file.name.endsWith('.doc')) mimeType = 'application/msword';
  }

  try {
    // Step 1: Request upload ticket and signed URL from Vercel API
    const ticketRes = await fetch('/api/resume', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'create_ticket',
        submission_id: submissionId,
        filename: file.name,
        mime_type: mimeType || 'application/pdf',
        file_size_bytes: file.size,
      }),
    });

    const ticketData = await ticketRes.json();
    if (!ticketRes.ok || !ticketData.ticket_id || !ticketData.upload_url) {
      return {
        success: false,
        error: ticketData.error || 'Failed to initialize secure upload ticket.',
      };
    }

    // Step 2: Upload binary bytes directly to private signed upload URL
    const uploadRes = await fetch(ticketData.upload_url, {
      method: 'PUT',
      headers: {
        'Content-Type': mimeType || 'application/pdf',
      },
      body: file,
    });

    if (!uploadRes.ok) {
      return {
        success: false,
        error: 'Failed to upload resume binary to secure storage.',
      };
    }

    // Step 3: Request server-side magic header validation
    const validateRes = await fetch('/api/resume', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'validate_ticket',
        ticket_id: ticketData.ticket_id,
      }),
    });

    const validateData = await validateRes.json();
    if (!validateRes.ok || validateData.status !== 'validated') {
      return {
        success: false,
        error:
          validateData.error ||
          'Uploaded file failed document format verification.',
      };
    }

    return {
      success: true,
      ticket_id: ticketData.ticket_id,
      storage_path: ticketData.storage_path,
    };
  } catch (err: any) {
    console.error('[Resume Upload Error]:', err.message);
    return {
      success: false,
      error: `Network error during resume upload: ${err.message}`,
    };
  }
}
