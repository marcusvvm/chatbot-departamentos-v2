module.exports = {
    apps: [
        {
            name: 'bia-front',
            script: 'npm',
            args: 'start',
            watch: true,
            watch_delay: 1000,
            ignore_watch: ['node_modules', 'logs'],
        },
    ],
}