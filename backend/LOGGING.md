# Logging System

## Overview

The application uses a structured logging system built on NestJS Logger with environment-based configuration.

## Features

- **Structured Logging**: JSON format in production for easy aggregation
- **Environment-Based**: Pretty console in development, JSON in production
- **Context Tracking**: Each log includes the module/service context
- **Log Levels**: Error, Warn, Log, Debug, Verbose
- **Timestamp**: ISO 8601 format for all logs

## Configuration

### Environment Variables

```env
# Set logging level (error, warn, log, debug, verbose)
LOG_LEVEL=debug

# Set environment (affects output format)
NODE_ENV=production
```

### Log Levels

- **error**: Critical errors that need immediate attention
- **warn**: Warning messages for potential issues
- **log**: General informational messages (default in production)
- **debug**: Detailed debugging information (default in development)
- **verbose**: Very detailed tracing information

## Usage

### In Services/Controllers

```typescript
import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class MyService {
  private readonly logger = new Logger(MyService.name);

  async doSomething() {
    this.logger.log('Doing something');

    try {
      // ... code
      this.logger.debug('Detailed info', { userId: 123 });
    } catch (error) {
      this.logger.error('Operation failed', error.stack);
    }
  }
}
```

### Log Format

#### Development (Console)
```
[LOG] 2025-12-15T10:30:45.123Z [MyService] Doing something
[ERROR] 2025-12-15T10:30:46.456Z [MyService] Operation failed
Error: Something went wrong
    at MyService.doSomething (...)
```

#### Production (JSON)
```json
{
  "timestamp": "2025-12-15T10:30:45.123Z",
  "level": "log",
  "context": "MyService",
  "message": "Doing something"
}
```

## Log Aggregation

### Recommended Setup

For production, integrate with log aggregation services:

1. **ELK Stack** (Elasticsearch, Logstash, Kibana)
   - Parse JSON logs with Logstash
   - Index in Elasticsearch
   - Visualize with Kibana

2. **CloudWatch Logs** (AWS)
   - Stream stdout to CloudWatch
   - Create metric filters for errors
   - Set up alarms

3. **Datadog**
   - Install Datadog agent
   - Configure log collection from stdout
   - Use built-in dashboards

4. **Splunk**
   - Forward logs to Splunk
   - Create custom dashboards
   - Set up alerts

### Example: Docker + ELK

```yaml
# docker-compose.yml
version: '3'
services:
  app:
    build: .
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"

  logstash:
    image: docker.elastic.co/logstash/logstash:8.0.0
    volumes:
      - ./logstash.conf:/usr/share/logstash/pipeline/logstash.conf
```

```conf
# logstash.conf
input {
  file {
    path => "/var/log/app/*.log"
    codec => "json"
  }
}

filter {
  if [level] == "error" {
    mutate {
      add_tag => ["error"]
    }
  }
}

output {
  elasticsearch {
    hosts => ["elasticsearch:9200"]
  }
}
```

## Best Practices

### DO:
- ✅ Use appropriate log levels (error for errors, debug for debugging)
- ✅ Include context in constructor: `new Logger(MyService.name)`
- ✅ Log errors with stack traces: `logger.error(message, error.stack)`
- ✅ Log at entry/exit of critical operations
- ✅ Use structured data in production

### DON'T:
- ❌ Log sensitive data (passwords, tokens, PII)
- ❌ Use console.log directly (use Logger instead)
- ❌ Log inside tight loops (performance impact)
- ❌ Include circular references in log objects
- ❌ Over-log in production (use appropriate levels)

### Sensitive Data Handling

```typescript
// ❌ BAD
this.logger.log(`User logged in: ${JSON.stringify(user)}`);

// ✅ GOOD
this.logger.log(`User logged in: ${user.email}`);
this.logger.debug(`Login successful`, { userId: user.id, email: user.email });
```

## Monitoring & Alerts

### Critical Errors

Set up alerts for:
- Error rate > 10 per minute
- Database connection failures
- Redis connection failures
- API response time > 5s
- Memory usage > 80%

### Example Alert Query (CloudWatch)

```
filter @message like /ERROR/
| stats count() as error_count by bin(5m)
| filter error_count > 10
```

### Example Alert Query (Datadog)

```
log.level:error
group by:context
count > 10 in 5m
```

## Performance Considerations

- Logging is synchronous - avoid excessive logging in hot paths
- JSON serialization has overhead - use debug/verbose for detailed logs
- File I/O can be slow - use async transports in production
- Rotate log files to prevent disk space issues

## Troubleshooting

### Logs not appearing?

1. Check `LOG_LEVEL` environment variable
2. Verify context is set: `new Logger(ClassName.name)`
3. Check stdout/stderr redirection
4. Verify log aggregation service is running

### Too many logs?

1. Increase `LOG_LEVEL` to `warn` or `error`
2. Disable debug logs in production
3. Add filters in log aggregation service

### Logs missing stack traces?

```typescript
// Ensure you pass error.stack as second parameter
catch (error) {
  this.logger.error('Operation failed', error.stack);
}
```

## Migration from console.log

Replace all `console.log/error/warn` with Logger:

```typescript
// Before
console.log('Hello');
console.error('Error:', error);

// After
this.logger.log('Hello');
this.logger.error('Error occurred', error.stack);
```
