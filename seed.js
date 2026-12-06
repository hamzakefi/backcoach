const bcrypt = require('bcryptjs');
const User = require('./models/User');

async function seedDatabase() {
  await User.collection.dropIndex('email_1').catch(() => {});
  const salt = await bcrypt.genSalt(10);

  let admin = await User.findOne({ username: 'admin' });
  if (!admin) {
    const adminPass = await bcrypt.hash('admin123', salt);
    admin = await User.create({
      username: 'admin',
      pass: adminPass,
      role: 'admin',
      coachId: null,
      profile: null,
    });
  }

  let coach = await User.findOne({ username: 'coach' });
  if (!coach) {
    const coachPass = await bcrypt.hash('coach123', salt);
    coach = await User.create({
      username: 'coach',
      pass: coachPass,
      role: 'coach',
      coachId: null,
      profile: null,
    });
  }

  const user = await User.findOne({ username: 'user' });
  if (!user) {
    const userPass = await bcrypt.hash('user123', salt);
    await User.create({
      username: 'user',
      pass: userPass,
      role: 'user',
      coachId: coach._id,
      profile: null,
    });
  }

  console.log('Comptes de démonstration vérifiés/initialisés (admin / coach / user).');
}

module.exports = seedDatabase;
