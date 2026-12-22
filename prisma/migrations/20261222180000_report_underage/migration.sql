-- Motivo novo de denúncia: a pessoa parece ter menos de 18 anos (ADR 0047).
ALTER TYPE "report_reason" ADD VALUE 'UNDERAGE' BEFORE 'OTHER';
