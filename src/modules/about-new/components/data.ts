import type { CopyTranslator } from '@/i18n/messages'
import { COMPANY_NAME } from "@/lib/company"

export const aboutImageUrls = {
  baozhuang: "https://shop.laifappe.com/homepage/baozhuang-a7e56df140.webp",
  canku02: "https://shop.laifappe.com/homepage/canku02-5cbd18a7cb.webp",
  chhuangfan2: "https://shop.laifappe.com/homepage/chhuangfan2-3cbf471e74.webp",
  chuangfang: "https://shop.laifappe.com/homepage/chuangfang-8d0a76be41.webp",
  chuangfang3: "https://shop.laifappe.com/homepage/chuangfang3-5f1535734d.webp",
  email: "https://shop.laifappe.com/homepage/email-99d53a9f4a.webp",
  factoryFacility: "https://shop.laifappe.com/homepage/factory-facility-793ca4aa0f.webp",
  hero02: "https://shop.laifappe.com/homepage/hero02-2a99dcb0f1.webp",
  officeTeam02: "https://shop.laifappe.com/homepage/office-team02-7d7151ec94.webp",
  oemOdmCapabilities: "/homepage/custom-ppe-workwear-workflow-hd.webp",
  productionFloor: "https://shop.laifappe.com/homepage/productionfloor-6e9249f950.webp",
  wuliu: "https://shop.laifappe.com/homepage/wuliu-ee38d3b5b3.webp",
  zhanghui01: "https://shop.laifappe.com/homepage/zhanghui01-c7d39b4b03.webp",
  zhanghui02: "https://shop.laifappe.com/homepage/zhanghui02-98377a6a8f.webp",
  zhanshiting: "https://shop.laifappe.com/homepage/zhanshiting-157199625c.webp",
  zhengshu: "https://shop.laifappe.com/homepage/zhengshu-a1b9e78882.webp",
} as const

export const getHeroStats = (t: CopyTranslator<'About'>) => ([
  { value: "2003", label: t('foundedInFoshan') },
  { value: "7", label: t('productionLines') },
  { value: "100+", label: t('technicians') },
  { value: "50+", label: t('exportCountries') },
])

export const getAuditPills = (t: CopyTranslator<'About'>) => ([
  t('factoryDirectPpePrograms'),
  t('certificateFilesOnRequest'),
  t('oemOdmSampleApproval'),
  t('preShipmentPackingPhotos'),
  t('globalLogisticsCoordination'),
])

export const getSupplierFacts = (t: CopyTranslator<'About'>) => ([
  { label: t('business'), value: COMPANY_NAME },
  { label: t('founded'), value: "2003" },
  { label: t('location'), value: t('foshanGuangdongChina') },
  { label: t('focus'), value: t('industrialPpeManufacturingAndSourcing') },
  { label: t('mainCategories'), value: t('glovesSafetyShoesHelmetsWorkwearEyeAndRespiratoryProtection') },
])

export const getCompanyIntroParagraphs = (t: CopyTranslator<'About'>) => ([
  t('foundedInFoshanIn2003YuelaifaStartedBySupplyingA'),
  t('asTheYuelaifaAndLaifappeBrandsDevelopedTheCompanyBuilt'),
  t('ourFactoryProductionCoversCorePpeCategoriesIncludingWorkGloves'),
])

export const getCompanyHighlights = (t: CopyTranslator<'About'>) => ([
  { value: "2003", label: t('established') },
  { value: "7", label: t('corePpeCategories') },
  { value: "OEM", label: t('brandingSupport') },
  { value: "B2B", label: t('procurementFocus') },
])

export const getCompanyIntroImages = (t: CopyTranslator<'About'>) => ([
  {
    image: aboutImageUrls.chuangfang,
    title: t('factoryCampusEntrance'),
    description: t('yuelaifaProductionCampusAndCompanyEntranceInFoshan'),
  },
  {
    image: aboutImageUrls.chhuangfan2,
    title: t('companyBuildingFacade'),
    description: t('realOfficeAndFactoryBuildingWithVisibleYuelaifaSignage'),
  },
  {
    image: aboutImageUrls.chuangfang3,
    title: t('workshopWarehouseAndPacking'),
    description: t('productionFloorMaterialStorageAndPackingWorkflowInOneSourcing'),
  },
])

export const getBusinessScope = (t: CopyTranslator<'About'>) => ([
  t('headHandFootBodyEyeRespiratoryAndFallProtection'),
  t('yuelaifaLaifappeBrandedPpeAndPrivateLabelPrograms'),
  t('factoryProductionForGlovesSafetyShoesHelmetsWorkwearAndRelated'),
  t('bulkOrderCoordinationSampleApprovalPackagingCertificatesAndExportShipment'),
])

export const getPresencePhotos = (t: CopyTranslator<'About'>) => ([
  {
    image: aboutImageUrls.factoryFacility,
    title: t('factoryFacility'),
    label: t('productionPlant'),
    description: t('factoryEquipmentAndProductionSpaceForProtectiveAndSafetyProducts'),
  },
  {
    image: aboutImageUrls.zhanshiting,
    title: t('showroomAndStoreDisplay'),
    label: t('realProductDisplay'),
    description: t('ppeCategoriesDisplayedForSampleReviewComparisonAndBuyerVisits'),
  },
  {
    image: aboutImageUrls.officeTeam02,
    title: t('officeTeam'),
    label: t('salesAndOperations'),
    description: t('officeWorkspaceForQuotationOrderFollowUpDocumentPreparationAnd'),
  },
  {
    image: aboutImageUrls.zhanghui01,
    title: t('customerDiscussions'),
    label: t('buyerMeeting'),
    description: t('faceToFaceProductReviewWithDistributorsAndOverseasProcurement'),
  },
])

export const getFactorySteps = (t: CopyTranslator<'About'>) => ([
  {
    number: "01",
    title: t('materialAndSpecificationReview'),
    description: t('confirmMaterialsPerformanceRequirementsSizeGradingColorPackagingAndTarget'),
  },
  {
    number: "02",
    title: t('controlledProduction'),
    description: t('coordinateProductionLinesAroundConfirmedSamplesOrderQuantityLabelingAnd'),
  },
  {
    number: "03",
    title: t('inProcessInspection'),
    description: t('checkWorkmanshipFitLabelingPackingDetailsAndProductConsistencyBefore'),
  },
  {
    number: "04",
    title: t('shipmentDocumentation'),
    description: t('provideProductPhotosPackingDetailsCertificatesAndLogisticsCoordinationBefore'),
  },
])

export const getCertifications = (t: CopyTranslator<'About'>) => ([
  { mark: t('ce'), label: t('euComplianceDocuments') },
  { mark: t('iso'), label: t('9001QualityManagement') },
  { mark: t('ansi'), label: t('iseaProductStandards') },
  { mark: t('en'), label: "388 / 397 / 166 / 20345" },
  { mark: t('bsci'), label: t('auditSupport') },
])

export const getOemCapabilities = (t: CopyTranslator<'About'>) => ([
  {
    title: t('materialOptions'),
    description: t('selectFabricsCoatingLeatherOutsoleShellLensesReflectiveTapeLabels'),
  },
  {
    title: t('productSpecification'),
    description: t('refineFitGripProtectionLevelComfortColorSizeRangeAnd'),
  },
  {
    title: t('privateLabelPackaging'),
    description: t('supportLogoApplicationHangTagsBarcodeLabelsPolybagsColorBoxes'),
  },
  {
    title: t('sampleApproval2'),
    description: t('reviewSamplesForMaterialWorkmanshipColorPackagingAndDocumentsBefore'),
  },
])

export const getDeliverySteps = (t: CopyTranslator<'About'>) => ([
  { title: t('quote'), detail: t('itemizedUnitPriceMoqPackagingCertificateScopeAndLeadTime') },
  { title: t('sample'), detail: t('sampleReviewOrPhotoConfirmationBeforeOrderScaleUp') },
  { title: t('production'), detail: t('batchProductionWithInProcessChecksAndPackagingConfirmation') },
  { title: t('shipping'), detail: t('fobCifDdpSeaFreightAirFreightOrExpressShipment') },
])

export const getBuyerProof = (t: CopyTranslator<'About'>) => ([
  {
    image: aboutImageUrls.zhanghui01,
    title: t('tradeShowProductReview'),
    description: t('buyersCanCompareMaterialsProductCategoriesAndSampleQualityDirectly'),
  },
  {
    image: aboutImageUrls.zhanghui02,
    title: t('distributorConversations'),
    description: t('weSupportPpeImportersAndDistributorsWithCatalogCertificatePackaging'),
  },
])
