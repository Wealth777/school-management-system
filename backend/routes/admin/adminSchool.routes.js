const router = require("express").Router();
const controller = require("../../controllers/admin/adminSchool.controller.js");
const onboardingController = require("../../controllers/admin/proprietorOnboarding.controller.js");
const { reasonSchema: onboardingReasonSchema } = require("../../validators/school/proprietorOnboarding.validator.js");
const schoolLogoUpload = require("../../middleware/schoolLogoUpload.js");
const validateRequest = require("../../middleware/validateRequest.js");
const {
  createSchoolSchema,
  schoolIdSchema,
  reasonSchema,
  reconsiderSchema,
  listSchoolsSchema,
  activitiesSchema,
  slugParamsSchema,
  updateSlugSchema,
} = require("../../validators/admin/adminSchool.validator.js");

router.post(
  "/",
  validateRequest({ body: createSchoolSchema }),
  controller.create,
);

router.get("/statistics", controller.statistics);

router.get("/slug-availability/:slug", validateRequest({ params: slugParamsSchema }), controller.checkSlugAvailability);

router.get(
  "/activities",
  validateRequest({ query: activitiesSchema }),
  controller.platformActivities,
);

router.get("/", validateRequest({ query: listSchoolsSchema }), controller.list);

router.get("/:schoolId/proprietor-onboarding", validateRequest({ params: schoolIdSchema }), onboardingController.status);
router.post("/:schoolId/proprietor-onboarding/invitation/regenerate", validateRequest({ params: schoolIdSchema }), onboardingController.regenerate);
router.delete("/:schoolId/proprietor-onboarding/invitation", validateRequest({ params: schoolIdSchema }), onboardingController.invalidate);
router.patch("/:schoolId/proprietor-onboarding/block", validateRequest({ params: schoolIdSchema, body: onboardingReasonSchema }), onboardingController.block);
router.patch("/:schoolId/proprietor-onboarding/unblock", validateRequest({ params: schoolIdSchema }), onboardingController.unblock);

router.get(
  "/:schoolId/activities",
  validateRequest({ params: schoolIdSchema, query: activitiesSchema }),
  controller.activities,
);

router.patch(
  "/:schoolId/approve",
  validateRequest({ params: schoolIdSchema }),
  controller.approve,
);

router.patch(
  "/:schoolId/reject",
  validateRequest({ params: schoolIdSchema, body: reasonSchema }),
  controller.reject,
);

router.patch(
  "/:schoolId/reconsider",
  validateRequest({ params: schoolIdSchema, body: reconsiderSchema }),
  controller.reconsider,
);

router.patch(
  "/:schoolId/activate",
  validateRequest({ params: schoolIdSchema }),
  controller.activate,
);

router.patch(
  "/:schoolId/suspend",
  validateRequest({ params: schoolIdSchema, body: reasonSchema }),
  controller.suspend,
);

router.patch(
  "/:schoolId/deactivate",
  validateRequest({ params: schoolIdSchema, body: reasonSchema }),
  controller.deactivate,
);

router.patch(
  "/:schoolId/slug",
  validateRequest({ params: schoolIdSchema, body: updateSlugSchema }),
  controller.updateSlug,
);

router.patch(
  "/:schoolId/logo",
  validateRequest({ params: schoolIdSchema }),
  schoolLogoUpload,
  controller.updateLogo,
);

router.delete(
  "/:schoolId/logo",
  validateRequest({ params: schoolIdSchema }),
  controller.deleteLogo,
);

router.get(
  "/:schoolId",
  validateRequest({ params: schoolIdSchema }),
  controller.get,
);

module.exports = router;
