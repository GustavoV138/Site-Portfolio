import { Pipe, PipeTransform, inject } from '@angular/core';
import { I18nService } from '../../core/services/i18n.service';
import { I18n } from '../../core/models/i18n.model';

@Pipe({
  name: 'translate',
  standalone: true,
  pure: false, // Permite atualização reativa imediata quando o signal de idioma muda
})
export class TranslatePipe implements PipeTransform {
  private readonly i18n = inject(I18nService);

  transform(
    value: string | I18n | null | undefined,
    params?: Record<string, string | number>,
  ): string {
    if (!value) {
      return '';
    }

    // Se for um objeto do tipo I18n { pt: string, en: string }
    if (typeof value === 'object' && 'pt' in value && 'en' in value) {
      return this.i18n.translateI18n(value as I18n);
    }

    // Se for uma chave de tradução nos arquivos JSON
    if (typeof value === 'string') {
      return this.i18n.translate(value, params);
    }

    return '';
  }
}
