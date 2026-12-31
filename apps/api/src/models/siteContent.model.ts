import { type HydratedDocument, type Model, Schema, model } from 'mongoose';
import mongoose from 'mongoose';

export interface IAboutAchievement {
  value: string;
  label: string;
  detail: string;
}

export interface IAboutProject {
  id: string;
  title: string;
  category: string;
  location: string;
  year: string;
  imageUrl?: string;
  summary: string;
  highlights: string[];
}

export interface IAboutPrinciple {
  title: string;
  description: string;
}

export interface ISiteContent {
  key: 'about';
  heroBadge: string;
  heroTitle: string;
  heroHighlight: string;
  heroSubtitle: string;
  heroImageUrl?: string;
  achievements: IAboutAchievement[];
  projects: IAboutProject[];
  principles: IAboutPrinciple[];
  createdAt: Date;
  updatedAt: Date;
}

export type SiteContentDocument = HydratedDocument<ISiteContent>;
export type SiteContentModelType = Model<ISiteContent>;

const achievementSchema = new Schema<IAboutAchievement>(
  {
    value: { type: String, required: true, trim: true, maxlength: 40 },
    label: { type: String, required: true, trim: true, maxlength: 100 },
    detail: { type: String, required: true, trim: true, maxlength: 400 },
  },
  { _id: false },
);

const projectSchema = new Schema<IAboutProject>(
  {
    id: { type: String, required: true, trim: true, maxlength: 80 },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    category: { type: String, required: true, trim: true, maxlength: 80 },
    location: { type: String, required: true, trim: true, maxlength: 100 },
    year: { type: String, required: true, trim: true, maxlength: 20 },
    imageUrl: { type: String, trim: true, maxlength: 600, default: '' },
    summary: { type: String, required: true, trim: true, maxlength: 1000 },
    highlights: { type: [String], default: [] },
  },
  { _id: false },
);

const principleSchema = new Schema<IAboutPrinciple>(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 500 },
  },
  { _id: false },
);

const siteContentSchema = new Schema<ISiteContent>(
  {
    key: {
      type: String,
      required: true,
      enum: ['about'],
      unique: true,
    },
    heroBadge: { type: String, required: true, trim: true, maxlength: 80 },
    heroTitle: { type: String, required: true, trim: true, maxlength: 160 },
    heroHighlight: { type: String, required: true, trim: true, maxlength: 160 },
    heroSubtitle: { type: String, required: true, trim: true, maxlength: 1000 },
    heroImageUrl: { type: String, trim: true, maxlength: 600, default: '' },
    achievements: { type: [achievementSchema], default: [] },
    projects: { type: [projectSchema], default: [] },
    principles: { type: [principleSchema], default: [] },
  },
  {
    collection: 'siteContents',
    timestamps: true,
  },
);

export const SiteContentModel: SiteContentModelType =
  (mongoose.models.SiteContent as SiteContentModelType | undefined) ??
  model<ISiteContent>('SiteContent', siteContentSchema);
