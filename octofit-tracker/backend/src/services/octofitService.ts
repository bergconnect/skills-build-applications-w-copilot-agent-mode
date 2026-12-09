import mongoose from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

function httpError(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}

function isValidObjectId(value: unknown): value is string {
  return typeof value === 'string' && mongoose.isValidObjectId(value);
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object') throw httpError(400, 'Activity input is required');
  const body = input as Record<string, unknown>;
  if (!isValidObjectId(body.userId) || !isValidObjectId(body.teamId)) {
    throw httpError(400, 'A valid userId and teamId are required');
  }
  if (typeof body.type !== 'string' || body.type.trim().length === 0) {
    throw httpError(400, 'Activity type is required');
  }
  if (typeof body.minutes !== 'number' || !Number.isFinite(body.minutes) || body.minutes < 1) {
    throw httpError(400, 'Minutes must be a positive number');
  }
  const [user, team] = await Promise.all([
    User.findById(body.userId).lean(),
    Team.findById(body.teamId).lean(),
  ]);
  if (!user || !team) throw httpError(404, 'User or team not found');
  return Activity.create({
    user: body.userId,
    team: body.teamId,
    type: body.type.trim(),
    minutes: body.minutes,
    points: body.minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!input || typeof input !== 'object') throw httpError(400, 'Team input is required');
  const body = input as Record<string, unknown>;
  if (typeof body.name !== 'string' || body.name.trim().length === 0) {
    throw httpError(400, 'Team name is required');
  }
  if (typeof body.mascot !== 'string' || body.mascot.trim().length === 0) {
    throw httpError(400, 'Team mascot is required');
  }
  const members = body.members === undefined ? [] : body.members;
  if (!Array.isArray(members) || members.some((member) => !isValidObjectId(member))) {
    throw httpError(400, 'Team members must contain valid user IDs');
  }
  if (members.length > 0) {
    const count = await User.countDocuments({ _id: { $in: members } });
    if (count !== members.length) throw httpError(404, 'One or more team members were not found');
  }
  return Team.create({ name: body.name.trim(), mascot: body.mascot.trim(), members });
}

export async function getLeaderboard() {
  const [teams, activities] = await Promise.all([Team.find().lean(), Activity.find().lean()]);
  const totals = new Map<string, number>();
  for (const activity of activities) {
    const teamId = activity.team?.toString();
    if (teamId) totals.set(teamId, (totals.get(teamId) ?? 0) + activity.points);
  }
  const ranked = teams
    .map((team) => ({
      teamName: team.name,
      totalPoints: totals.get(team._id.toString()) ?? 0,
    }))
    .sort((a, b) => b.totalPoints - a.totalPoints || a.teamName.localeCompare(b.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
  return ranked;
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail.trim().toLowerCase() }).lean();
  if (!user) throw httpError(404, 'User not found');
  const recentActivities = await Activity.find({ user: user._id })
    .sort({ occurredAt: -1 })
    .limit(5)
    .lean();
  const focus = recentActivities.length > 0
    ? recentActivities[0].type === 'run' || recentActivities[0].type === 'cycle'
      ? 'endurance'
      : recentActivities[0].type
    : user.fitnessGoal;
  const suggestions = await Workout.find({ focus }).lean();
  const matching = suggestions.length > 0
    ? suggestions
    : await Workout.find().lean();
  const reason = recentActivities.length > 0
    ? `Suggested for your recent ${recentActivities[0].type} activity and ${focus} goal`
    : `Suggested to support your ${focus} fitness goal`;
  return matching.map((workout) => ({ ...workout, reason }));
}

export { User };
