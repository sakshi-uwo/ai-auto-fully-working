import cron from 'node-cron';
import notificationService from '../services/NotificationService.js';

/**
 * AI_AUTO Notification Scheduler
 * Runs periodic tasks for the notification system.
 */
class Scheduler {
    constructor() {
        this.jobs = [];
    }

    /**
     * Initialize all cron jobs
     */
    init() {
        console.log('⏲️ Initializing Cron Jobs...');

        // Run every minute to check for scheduled notifications
        const notificationJob = cron.schedule('* * * * *', () => {
            notificationService.checkAndSendScheduledNotifications();
        }, {
            scheduled: true,
            timezone: "Asia/Kolkata"
        });

        this.jobs.push(notificationJob);
        console.log('✅ Cron Jobs started (Scheduled Notifications: Every 1 min)');
    }

    /**
     * Stop all cron jobs
     */
    stop() {
        this.jobs.forEach(job => job.stop());
        console.log('🛑 Cron Jobs stopped.');
    }
}

export default new Scheduler();
