import { aptitudeService } from '../services/aptitude.service.js';

export const getPlacementCompanies = async (req, res, next) => {
  try {
    const companies = await aptitudeService.getCompanies();
    res.json({
      success: true,
      data: companies,
    });
  } catch (error) {
    next(error);
  }
};

export const getPlacementCompanyById = async (req, res, next) => {
  try {
    const { companyId } = req.params;
    const company = await aptitudeService.getCompanyById(companyId);
    if (!company) {
      return res.status(404).json({
        success: false,
        message: `Company not found: ${companyId}`,
      });
    }
    res.json({
      success: true,
      data: company,
    });
  } catch (error) {
    next(error);
  }
};

export const getPlacementCompanyTests = async (req, res, next) => {
  try {
    const { companyId } = req.params;
    const tests = await aptitudeService.getCompanyTests(companyId);
    res.json({
      success: true,
      data: tests,
    });
  } catch (error) {
    next(error);
  }
};

export const getPlacementCompanyQuestions = async (req, res, next) => {
  try {
    const { companyId } = req.params;
    const questions = await aptitudeService.getCompanyQuestions(companyId);
    res.json({
      success: true,
      data: questions,
    });
  } catch (error) {
    next(error);
  }
};

export const getAptitudeQuestions = async (req, res, next) => {
  try {
    const questions = await aptitudeService.getAllQuestions();
    res.json({
      success: true,
      data: questions,
    });
  } catch (error) {
    next(error);
  }
};

export const getMostRepeatedTests = async (req, res, next) => {
  try {
    const tests = await aptitudeService.getMostRepeatedTests();
    res.json({
      success: true,
      data: tests,
    });
  } catch (error) {
    next(error);
  }
};

export const getAptitudeCategories = async (req, res, next) => {
  try {
    const categories = await aptitudeService.getCategories();
    res.json({
      success: true,
      data: categories,
    });
  } catch (error) {
    next(error);
  }
};

export const getAptitudeTopics = async (req, res, next) => {
  try {
    const { categoryId } = req.params;
    const { search, group } = req.query;
    const topics = await aptitudeService.getTopics(categoryId, { search, group });
    res.json({
      success: true,
      data: topics,
    });
  } catch (error) {
    next(error);
  }
};

export const getAptitudeTopicById = async (req, res, next) => {
  try {
    const { topicId } = req.params;
    const topic = await aptitudeService.getTopicById(topicId);
    if (!topic) {
      return res.status(404).json({
        success: false,
        message: `Topic not found: ${topicId}`,
      });
    }
    res.json({
      success: true,
      data: topic,
    });
  } catch (error) {
    next(error);
  }
};

export const getAptitudeTestById = async (req, res, next) => {
  try {
    const { testId } = req.params;
    const test = await aptitudeService.getTestById(testId);
    if (!test) {
      return res.status(404).json({
        success: false,
        message: `Test not found: ${testId}`,
      });
    }
    res.json({
      success: true,
      data: test,
    });
  } catch (error) {
    next(error);
  }
};

export const submitAptitudeTest = async (req, res, next) => {
  try {
    const { testId } = req.params;
    const { userAnswers, timeSpentSeconds } = req.body;
    const userId = req.user?.uid || req.user?.id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: { message: 'Authentication required.', code: 'UNAUTHORIZED' },
      });
    }

    const result = await aptitudeService.submitTest(testId, {
      userAnswers: userAnswers || {},
      timeSpentSeconds: timeSpentSeconds || 0,
      userId,
    });

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const getAptitudeTestAttempts = async (req, res, next) => {
  try {
    const { testId } = req.params;
    const userId = req.user?.uid || req.user?.id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: { message: 'Authentication required.', code: 'UNAUTHORIZED' },
      });
    }
    const attempts = await aptitudeService.getUserAttempts(userId, testId);
    res.json({
      success: true,
      data: attempts,
    });
  } catch (error) {
    next(error);
  }
};
