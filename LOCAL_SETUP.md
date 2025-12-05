# 🚀 Local Development Setup Guide

This guide will help you set up InsightWise for local development with SQLite3.

## 📋 Prerequisites

- **Node.js** (version 18 or higher)
- **npm** or **yarn**
- **Git**

## 🗄️ Database Configuration

Your application is configured to use **SQLite3** for local development. The database file will be created at `./db/custom.db`.

## 🛠️ Setup Steps

### Option 1: Automated Setup (Recommended)

**Windows Users:**
```bash
.\setup.bat
```

**Mac/Linux Users:**
```bash
chmod +x setup.sh
./setup.sh
```

### Option 2: Manual Setup

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Generate Prisma Client**
   ```bash
   npx prisma generate
   ```

3. **Setup Database**
   ```bash
   mkdir -p db
   npx prisma db push
   ```

4. **Start Development Server**
   ```bash
   npm run dev
   ```

## 🌐 Access Your Application

- **Application**: [http://localhost:3000](http://localhost:3000)
- **Database Viewer**: Run `npx prisma studio` and open [http://localhost:5555](http://localhost:5555)

## 📁 Database Commands

- **View Database**: `npx prisma studio`
- **Reset Database**: `npx prisma migrate reset`
- **Update Schema**: `npx prisma db push`
- **Generate Client**: `npx prisma generate`

## 🔧 Environment Variables

Your `.env.local` file contains:
- `DATABASE_URL`: Points to your SQLite database
- `NEXTAUTH_URL`: Set to `http://localhost:3000`
- `NEXTAUTH_SECRET`: Authentication secret

## 🐛 Troubleshooting

### Database Issues
If you encounter database errors:
1. Delete the `db/custom.db` file
2. Run `npx prisma db push` again

### Port Conflicts
If port 3000 is in use:
1. Stop the process using the port
2. Or modify the `dev` script in `package.json` to use a different port

### Permission Issues (Mac/Linux)
If you get permission errors:
```bash
chmod +x setup.sh
```

## 📚 Development Workflow

1. **Make Changes**: Edit your code
2. **Database Changes**: If you modified `prisma/schema.prisma`, run `npx prisma db push`
3. **View Database**: Use `npx prisma studio` to inspect your data
4. **Test**: Open [http://localhost:3000](http://localhost:3000)

## 🎯 Next Steps

- Explore the application features
- Check the `src/` directory for the codebase
- Review `prisma/schema.prisma` for database models
- Modify components in `src/components/` as needed

---

Happy coding! 🚀