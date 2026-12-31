import { DatePipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ArticleSummary } from './news.service';

@Component({
  selector: 'app-article-card',
  imports: [DatePipe, RouterLink],
  templateUrl: './article-card.html',
})
export class ArticleCard {
  readonly article = input.required<ArticleSummary>();
  readonly featured = input(false);
}
