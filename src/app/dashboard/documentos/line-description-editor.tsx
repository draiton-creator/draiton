'use client';

import { type ReactNode } from 'react';
import { Bold, Italic, List, Heading3, Eraser } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

type LineDescriptionEditorProps = {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
};

const wrapSelection = (value: string, before: string, after = before) => {
  const textarea = document.activeElement as HTMLTextAreaElement | null;
  if (!textarea || textarea.tagName !== 'TEXTAREA') {
    return `${value}${value ? '\n' : ''}${before}texto${after}`;
  }

  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const selectedText = value.slice(start, end) || 'texto';
  return `${value.slice(0, start)}${before}${selectedText}${after}${value.slice(end)}`;
};

const prefixSelectionLines = (value: string, prefix: string) => {
  const textarea = document.activeElement as HTMLTextAreaElement | null;
  if (!textarea || textarea.tagName !== 'TEXTAREA') {
    return `${value}${value ? '\n' : ''}${prefix}texto`;
  }

  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const selectedText = value.slice(start, end) || 'texto';
  const formattedText = selectedText
    .split('\n')
    .map((line) => `${prefix}${line}`)
    .join('\n');

  return `${value.slice(0, start)}${formattedText}${value.slice(end)}`;
};

const clearMarkdown = (value: string) => value
  .replace(/\*\*(.*?)\*\*/g, '$1')
  .replace(/\*(.*?)\*/g, '$1')
  .replace(/^###\s+/gm, '')
  .replace(/^-\s+/gm, '');

const renderInlinePreview = (text: string) => {
  const parts = text.split(/(\*\*.*?\*\*|\*.*?\*)/g).filter(Boolean);
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return <em key={index}>{part.slice(1, -1)}</em>;
    }
    return <span key={index}>{part}</span>;
  });
};

const renderPreview = (description: string) => {
  if (!description.trim()) {
    return <p className="text-muted-foreground">La vista previa aparecerá aquí.</p>;
  }

  const lines = description.split('\n');
  const renderedLines: ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = () => {
    if (listItems.length === 0) return;
    renderedLines.push(
      <ul key={`list-${renderedLines.length}`} className="list-disc pl-5 my-1 space-y-0.5">
        {listItems.map((item, index) => (
          <li key={index}>{renderInlinePreview(item)}</li>
        ))}
      </ul>
    );
    listItems = [];
  };

  lines.forEach((line, index) => {
    if (line.startsWith('- ')) {
      listItems.push(line.slice(2));
      return;
    }

    flushList();

    if (line.startsWith('### ')) {
      renderedLines.push(<p key={index} className="font-semibold">{renderInlinePreview(line.slice(4))}</p>);
      return;
    }

    renderedLines.push(<p key={index}>{line ? renderInlinePreview(line) : '\u00A0'}</p>);
  });

  flushList();

  return <div className="space-y-1">{renderedLines}</div>;
};

export function LineDescriptionEditor({ value, onChange, disabled = false }: LineDescriptionEditorProps) {
  const applyFormat = (formatter: (currentValue: string) => string) => {
    if (disabled) return;
    onChange(formatter(value));
  };

  return (
    <div className="space-y-2">
      <div className="rounded-lg border bg-card">
        <div className="flex flex-wrap items-center gap-1 border-b bg-muted/30 p-1.5">
        <Button type="button" variant="ghost" size="sm" className="h-8 gap-1.5 px-2" disabled={disabled} onClick={() => applyFormat((currentValue) => wrapSelection(currentValue, '**'))} title="Negrita">
          <Bold className="h-3.5 w-3.5" />
          <span className="hidden lg:inline">Negrita</span>
        </Button>
        <Button type="button" variant="ghost" size="sm" className="h-8 gap-1.5 px-2" disabled={disabled} onClick={() => applyFormat((currentValue) => wrapSelection(currentValue, '*'))} title="Cursiva">
          <Italic className="h-3.5 w-3.5" />
          <span className="hidden lg:inline">Cursiva</span>
        </Button>
        <Button type="button" variant="ghost" size="sm" className="h-8 gap-1.5 px-2" disabled={disabled} onClick={() => applyFormat((currentValue) => prefixSelectionLines(currentValue, '- '))} title="Lista">
          <List className="h-3.5 w-3.5" />
          <span className="hidden lg:inline">Lista</span>
        </Button>
        <Button type="button" variant="ghost" size="sm" className="h-8 gap-1.5 px-2" disabled={disabled} onClick={() => applyFormat((currentValue) => prefixSelectionLines(currentValue, '### '))} title="Título pequeño">
          <Heading3 className="h-3.5 w-3.5" />
          <span className="hidden lg:inline">Título</span>
        </Button>
        <Button type="button" variant="ghost" size="sm" className="ml-auto h-8 gap-1.5 px-2" disabled={disabled} onClick={() => applyFormat(clearMarkdown)} title="Limpiar formato">
          <Eraser className="h-3.5 w-3.5" />
          <span className="hidden lg:inline">Limpiar</span>
        </Button>
        </div>
        <Textarea
          placeholder="Describe el servicio o producto. Puedes seleccionar texto y aplicar formato."
          value={value}
          onChange={(event) => onChange(event.target.value)}
          rows={4}
          className="min-h-[118px] resize-y rounded-none border-0 shadow-none focus-visible:ring-0"
          disabled={disabled}
        />
      </div>
      <div className="rounded-md border bg-muted/20 p-2 text-xs">
        <div className="mb-1 font-medium text-muted-foreground">Vista previa en factura</div>
        <div className="rounded bg-background p-2 text-sm text-foreground">
          {renderPreview(value)}
        </div>
      </div>
    </div>
  );
}
