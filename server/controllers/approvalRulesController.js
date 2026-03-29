import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Get all approval rules for the company
export const getApprovalRules = async (req, res) => {
  try {
    const companyId = req.user.companyId;

    const rules = await prisma.approvalRule.findMany({
      where: { companyId },
      include: {
        steps: {
          include: {
            approver: {
              select: {
                id: true,
                name: true,
                email: true,
                role: true
              }
            }
          },
          orderBy: {
            stepOrder: 'asc'
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    res.json({ rules });

  } catch (error) {
    console.error('Get approval rules error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to fetch approval rules'
    });
  }
};

// Create a new approval rule
export const createApprovalRule = async (req, res) => {
  try {
    const {
      name,
      description,
      ruleType,
      percentageThreshold,
      specificApproverId,
      steps,
      isActive = true
    } = req.body;

    const companyId = req.user.companyId;

    // Validate required fields
    if (!name || !ruleType || !steps || steps.length === 0) {
      return res.status(400).json({
        error: 'Missing required fields',
        message: 'Please provide name, rule type, and at least one step'
      });
    }

    // Validate rule type specific fields
    if (ruleType === 'CONDITIONAL' && (!percentageThreshold && !specificApproverId)) {
      return res.status(400).json({
        error: 'Invalid conditional rule',
        message: 'Conditional rules must have either percentage threshold or specific approver'
      });
    }

    // Validate steps
    for (const step of steps) {
      if (!step.stepOrder || step.stepOrder < 1) {
        return res.status(400).json({
          error: 'Invalid step order',
          message: 'Each step must have a valid step order'
        });
      }

      if (!step.isManagerStep && !step.approverId) {
        return res.status(400).json({
          error: 'Invalid step configuration',
          message: 'Non-manager steps must have an approver assigned'
        });
      }

      // Verify approver exists and belongs to company
      if (step.approverId) {
        const approver = await prisma.user.findFirst({
          where: {
            id: step.approverId,
            companyId
          }
        });

        if (!approver) {
          return res.status(400).json({
            error: 'Approver not found',
            message: 'Approver not found or does not belong to this company'
          });
        }
      }
    }

    // Deactivate all existing rules if the new rule is active
    if (isActive) {
      await prisma.approvalRule.updateMany({
        where: { companyId },
        data: { isActive: false }
      });
    }

    // Create the approval rule
    const rule = await prisma.approvalRule.create({
      data: {
        companyId,
        name,
        description,
        ruleType,
        percentageThreshold: percentageThreshold || null,
        specificApproverId: specificApproverId || null,
        isActive
      }
    });

    // Create approval steps
    const createdSteps = await Promise.all(
      steps.map(step =>
        prisma.approvalStep.create({
          data: {
            ruleId: rule.id,
            stepOrder: step.stepOrder,
            approverId: step.approverId || null,
            isManagerStep: step.isManagerStep || false,
            description: step.description || ''
          }
        })
      )
    );

    // Get the complete rule with steps
    const completeRule = await prisma.approvalRule.findUnique({
      where: { id: rule.id },
      include: {
        steps: {
          include: {
            approver: {
              select: {
                id: true,
                name: true,
                email: true,
                role: true
              }
            }
          },
          orderBy: {
            stepOrder: 'asc'
          }
        }
      }
    });

    // Create notification for admins
    const admins = await prisma.user.findMany({
      where: {
        companyId,
        role: 'ADMIN'
      }
    });

    for (const admin of admins) {
      await prisma.notification.create({
        data: {
          userId: admin.id,
          title: 'New Approval Rule Created',
          message: `A new approval rule "${name}" has been ${isActive ? 'activated' : 'created'}.`,
          type: 'INFO',
          link: '/admin/rules'
        }
      });
    }

    res.status(201).json({
      rule: completeRule,
      message: 'Approval rule created successfully'
    });

  } catch (error) {
    console.error('Create approval rule error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to create approval rule'
    });
  }
};

// Update an existing approval rule
export const updateApprovalRule = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      description,
      ruleType,
      percentageThreshold,
      specificApproverId,
      steps,
      isActive
    } = req.body;

    const companyId = req.user.companyId;
    const ruleId = parseInt(id);

    // Verify rule exists and belongs to company
    const existingRule = await prisma.approvalRule.findFirst({
      where: {
        id: ruleId,
        companyId
      }
    });

    if (!existingRule) {
      return res.status(404).json({
        error: 'Rule not found',
        message: 'Approval rule not found or access denied'
      });
    }

    // Validate rule type specific fields
    if (ruleType === 'CONDITIONAL' && (!percentageThreshold && !specificApproverId)) {
      return res.status(400).json({
        error: 'Invalid conditional rule',
        message: 'Conditional rules must have either percentage threshold or specific approver'
      });
    }

    // Validate steps
    if (steps && steps.length > 0) {
      for (const step of steps) {
        if (!step.stepOrder || step.stepOrder < 1) {
          return res.status(400).json({
            error: 'Invalid step order',
            message: 'Each step must have a valid step order'
          });
        }

        if (!step.isManagerStep && !step.approverId) {
          return res.status(400).json({
            error: 'Invalid step configuration',
            message: 'Non-manager steps must have an approver assigned'
          });
        }

        // Verify approver exists and belongs to company
        if (step.approverId) {
          const approver = await prisma.user.findFirst({
            where: {
              id: step.approverId,
              companyId
            }
          });

          if (!approver) {
            return res.status(400).json({
              error: 'Approver not found',
              message: 'Approver not found or does not belong to this company'
            });
          }
        }
      }
    }

    // Deactivate all other rules if this rule is being activated
    if (isActive) {
      await prisma.approvalRule.updateMany({
        where: {
          companyId,
          id: { not: ruleId }
        },
        data: { isActive: false }
      });
    }

    // Update the rule
    const updatedRule = await prisma.approvalRule.update({
      where: { id: ruleId },
      data: {
        name,
        description,
        ruleType,
        percentageThreshold: percentageThreshold || null,
        specificApproverId: specificApproverId || null,
        isActive
      }
    });

    // Update steps if provided
    let updatedSteps = [];
    if (steps && steps.length > 0) {
      // Delete existing steps
      await prisma.approvalStep.deleteMany({
        where: { ruleId }
      });

      // Create new steps
      updatedSteps = await Promise.all(
        steps.map(step =>
          prisma.approvalStep.create({
            data: {
              ruleId,
              stepOrder: step.stepOrder,
              approverId: step.approverId || null,
              isManagerStep: step.isManagerStep || false,
              description: step.description || ''
            }
          })
        )
      );
    }

    // Get the complete updated rule
    const completeRule = await prisma.approvalRule.findUnique({
      where: { id: ruleId },
      include: {
        steps: {
          include: {
            approver: {
              select: {
                id: true,
                name: true,
                email: true,
                role: true
              }
            }
          },
          orderBy: {
            stepOrder: 'asc'
          }
        }
      }
    });

    // Create notification for admins
    const admins = await prisma.user.findMany({
      where: {
        companyId,
        role: 'ADMIN'
      }
    });

    for (const admin of admins) {
      await prisma.notification.create({
        data: {
          userId: admin.id,
          title: 'Approval Rule Updated',
          message: `The approval rule "${name}" has been updated.`,
          type: 'INFO',
          link: '/admin/rules'
        }
      });
    }

    res.json({
      rule: completeRule,
      message: 'Approval rule updated successfully'
    });

  } catch (error) {
    console.error('Update approval rule error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to update approval rule'
    });
  }
};

// Delete an approval rule
export const deleteApprovalRule = async (req, res) => {
  try {
    const { id } = req.params;
    const companyId = req.user.companyId;
    const ruleId = parseInt(id);

    // Verify rule exists and belongs to company
    const existingRule = await prisma.approvalRule.findFirst({
      where: {
        id: ruleId,
        companyId
      }
    });

    if (!existingRule) {
      return res.status(404).json({
        error: 'Rule not found',
        message: 'Approval rule not found or access denied'
      });
    }

    // Check if rule is active
    if (existingRule.isActive) {
      return res.status(400).json({
        error: 'Cannot delete active rule',
        message: 'Please deactivate the rule before deleting it'
      });
    }

    // Delete the rule (this will cascade delete steps)
    await prisma.approvalRule.delete({
      where: { id: ruleId }
    });

    // Create notification for admins
    const admins = await prisma.user.findMany({
      where: {
        companyId,
        role: 'ADMIN'
      }
    });

    for (const admin of admins) {
      await prisma.notification.create({
        data: {
          userId: admin.id,
          title: 'Approval Rule Deleted',
          message: `The approval rule "${existingRule.name}" has been deleted.`,
          type: 'WARNING',
          link: '/admin/rules'
        }
      });
    }

    res.json({
      message: 'Approval rule deleted successfully'
    });

  } catch (error) {
    console.error('Delete approval rule error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to delete approval rule'
    });
  }
};

// Toggle rule activation
export const toggleRuleActivation = async (req, res) => {
  try {
    const { id } = req.params;
    const companyId = req.user.companyId;
    const ruleId = parseInt(id);

    // Verify rule exists and belongs to company
    const existingRule = await prisma.approvalRule.findFirst({
      where: {
        id: ruleId,
        companyId
      }
    });

    if (!existingRule) {
      return res.status(404).json({
        error: 'Rule not found',
        message: 'Approval rule not found or access denied'
      });
    }

    const newActiveState = !existingRule.isActive;

    // If activating this rule, deactivate all others
    if (newActiveState) {
      await prisma.approvalRule.updateMany({
        where: {
          companyId,
          id: { not: ruleId }
        },
        data: { isActive: false }
      });
    }

    // Update the rule
    const updatedRule = await prisma.approvalRule.update({
      where: { id: ruleId },
      data: { isActive: newActiveState }
    });

    // Create notification for admins
    const admins = await prisma.user.findMany({
      where: {
        companyId,
        role: 'ADMIN'
      }
    });

    for (const admin of admins) {
      await prisma.notification.create({
        data: {
          userId: admin.id,
          title: `Approval Rule ${newActiveState ? 'Activated' : 'Deactivated'}`,
          message: `The approval rule "${existingRule.name}" has been ${newActiveState ? 'activated' : 'deactivated'}.`,
          type: 'INFO',
          link: '/admin/rules'
        }
      });
    }

    res.json({
      rule: updatedRule,
      message: `Approval rule ${newActiveState ? 'activated' : 'deactivated'} successfully`
    });

  } catch (error) {
    console.error('Toggle rule activation error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to toggle rule activation'
    });
  }
};

// Test an approval rule with sample data
export const testApprovalRule = async (req, res) => {
  try {
    const { id } = req.params;
    const { testAmount, testCategory, testUserId } = req.body;
    const companyId = req.user.companyId;
    const ruleId = parseInt(id);

    // Verify rule exists and belongs to company
    const rule = await prisma.approvalRule.findFirst({
      where: {
        id: ruleId,
        companyId
      },
      include: {
        steps: {
          include: {
            approver: {
              select: {
                id: true,
                name: true,
                email: true,
                role: true
              }
            }
          },
          orderBy: {
            stepOrder: 'asc'
          }
        }
      }
    });

    if (!rule) {
      return res.status(404).json({
        error: 'Rule not found',
        message: 'Approval rule not found or access denied'
      });
    }

    // Get test user
    const testUser = await prisma.user.findFirst({
      where: {
        id: testUserId,
        companyId
      },
      include: {
        manager: true
      }
    });

    if (!testUser) {
      return res.status(400).json({
        error: 'Test user not found',
        message: 'Test user not found or does not belong to this company'
      });
    }

    // Simulate the approval process
    const testResult = {
      rule: {
        id: rule.id,
        name: rule.name,
        type: rule.ruleType
      },
      testInput: {
        amount: testAmount,
        category: testCategory,
        user: testUser.name
      },
      steps: [],
      wouldBeAutoApproved: false,
      totalSteps: 0,
      firstApprover: null
    };

    // Process each step
    for (const step of rule.steps) {
      let approver = null;
      let stepStatus = 'WAITING';

      if (step.isManagerStep) {
        if (testUser.manager) {
          approver = {
            id: testUser.manager.id,
            name: testUser.manager.name,
            email: testUser.manager.email,
            role: testUser.manager.role,
            isManagerStep: true
          };
          stepStatus = 'PENDING';
        } else {
          // Skip this step as no manager is assigned
          continue;
        }
      } else if (step.approver) {
        approver = {
          id: step.approver.id,
          name: step.approver.name,
          email: step.approver.email,
          role: step.approver.role,
          isManagerStep: false
        };
        stepStatus = 'PENDING';
      }

      if (approver) {
        testResult.steps.push({
          stepOrder: step.stepOrder,
          approver,
          status: stepStatus,
          description: step.description
        });

        // Set first approver
        if (!testResult.firstApprover && stepStatus === 'PENDING') {
          testResult.firstApprover = approver;
        }
      }
    }

    testResult.totalSteps = testResult.steps.length;
    testResult.wouldBeAutoApproved = testResult.totalSteps === 0;

    res.json({
      testResult,
      message: 'Approval rule test completed'
    });

  } catch (error) {
    console.error('Test approval rule error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to test approval rule'
    });
  }
};