export const initialSchema = {
  appSettings: "id, key, updatedAt, deletedAt",
} as const;

export const currentSchema = {
  mediaWorks: "&id, name, type, year, createdAt, updatedAt, deletedAt, *tagIds",
  mediaActivities:
    "&id, workId, status, startDate, completionDate, rating, createdAt, updatedAt, deletedAt, *attachmentIds",
  knowledgeRecords:
    "&id, title, domain, studyDate, status, reviewDate, createdAt, updatedAt, deletedAt, *tagIds, *attachmentIds",
  travelRecords:
    "&id, startDate, endDate, scope, createdAt, updatedAt, deletedAt, *companionIds, *tagIds, *attachmentIds",
  cities: "&id, name, region, country, createdAt, updatedAt, deletedAt",
  places: "&id, name, cityId, category, createdAt, updatedAt, deletedAt",
  travelVisits:
    "&id, travelId, visitType, cityId, placeId, visitDate, createdAt, updatedAt, deletedAt, *attachmentIds",
  companions: "&id, name, relation, createdAt, updatedAt, deletedAt",
  eventDefinitions:
    "&id, name, enabled, showOnHome, createdAt, updatedAt, deletedAt",
  eventOccurrences:
    "&id, eventDefinitionId, occurrenceDate, createdAt, updatedAt, deletedAt, *companionIds, *attachmentIds",
  annualGoals:
    "&id, year, goalType, dataSource, status, createdAt, updatedAt, deletedAt",
  annualReflections: "&id, year, createdAt, updatedAt, deletedAt",
  annualReportSnapshots:
    "&id, year, generatedAt, createdAt, updatedAt, deletedAt",
  tags: "&id, name, createdAt, updatedAt, deletedAt",
  attachments: "&id, fileName, mimeType, size, createdAt, updatedAt, deletedAt",
  attachmentBlobs: "&attachmentId",
  appSettings: "id, key, updatedAt, deletedAt",
} as const;

export const DATABASE_VERSION = 3;
