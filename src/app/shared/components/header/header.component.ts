import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { I18nService } from '../../../core/services/i18n.service';
import { ThemeService } from '../../../core/services/theme.service';
import { TranslatePipe } from '../../pipes/translate.pipe';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  templateUrl: './header.component.html',
})
export class HeaderComponent {
  readonly i18n = inject(I18nService);
  readonly themeService = inject(ThemeService);

  readonly navItems = [
    { href: '#inicio', labelKey: 'nav.home' },
    { href: '#sobre', labelKey: 'nav.about' },
    { href: '#projetos', labelKey: 'nav.projects' },
    { href: '#contato', labelKey: 'nav.contact' },
  ];
}
