// @ts-nocheck

import React from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  FlatList,
} from 'react-native';

export function StaticCard() {
  return (
    <View style={styles.card}>
      {/* Header */}
      <View style={styles.cardHeader}>
        <View style={styles.avatarPlaceholder}>
          <Text style={styles.avatarText}>JD</Text>
        </View>
        <View style={styles.headerInfo}>
          <Text style={styles.cardTitle}>John Doe</Text>
          <Text style={styles.cardSubtitle}>Software Engineer</Text>
        </View>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>Active</Text>
        </View>
      </View>

      {/* Divider */}
      <View style={styles.divider} />

      {/* Body */}
      <View style={styles.cardBody}>
        <Text style={styles.cardDescription}>
          Passionate about building clean, scalable mobile applications with React Native.
        </Text>

        {/* Nested Static Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>128</Text>
            <Text style={styles.statLabel}>Projects</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>4.9</Text>
            <Text style={styles.statLabel}>Rating</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>3yr</Text>
            <Text style={styles.statLabel}>Experience</Text>
          </View>
        </View>

        {/* Nested Static Tags */}
        <View style={styles.tagsRow}>
          {['React Native', 'TypeScript', 'Node.js'].map(tag => (
            <View key={tag} style={styles.tag}>
              <Text style={styles.tagText}>{tag}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Footer */}
      <View style={styles.cardFooter}>
        <TouchableOpacity style={styles.btnOutline}>
          <Text style={styles.btnOutlineText}>Message</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.btnPrimary}>
          <Text style={styles.btnPrimaryText}>View Profile</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}


function NestedCard({ item }) {
  return (
    <View style={styles.nestedCard}>
      <View style={styles.nestedCardLeft}>
        <View style={[styles.nestedIcon, { backgroundColor: item.color + '22' }]}>
          <Text style={{ fontSize: 16 }}>{item.icon}</Text>
        </View>
      </View>
      <View style={styles.nestedCardContent}>
        <Text style={styles.nestedTitle}>{item.title}</Text>
        <Text style={styles.nestedSubtitle}>{item.subtitle}</Text>
      </View>
      <Text style={[styles.nestedValue, { color: item.color }]}>{item.value}</Text>
    </View>
  );
}

export function DynamicCard({
  title = 'Unknown User',
  subtitle = '',
  initials = '??',
  description = '',
  stats = [],
  tags = [],
  items = [],
  onMessage,
  onView,
}) {
  return (
    <View style={styles.card}>
      {/* Header */}
      <View style={styles.cardHeader}>
        <View style={styles.avatarPlaceholder}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
        <View style={styles.headerInfo}>
          <Text style={styles.cardTitle}>{title}</Text>
          <Text style={styles.cardSubtitle}>{subtitle}</Text>
        </View>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>Active</Text>
        </View>
      </View>

      {/* Divider */}
      <View style={styles.divider} />

      {/* Body */}
      <View style={styles.cardBody}>
        {!!description && (
          <Text style={styles.cardDescription}>{description}</Text>
        )}

        {/* Dynamic Stats Row */}
        {stats.length > 0 && (
          <View style={styles.statsRow}>
            {stats.map((stat, index) => (
              <React.Fragment key={stat.label}>
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>{stat.value}</Text>
                  <Text style={styles.statLabel}>{stat.label}</Text>
                </View>
                {index < stats.length - 1 && <View style={styles.statDivider} />}
              </React.Fragment>
            ))}
          </View>
        )}

        {/* Dynamic Tags */}
        {tags.length > 0 && (
          <View style={styles.tagsRow}>
            {tags.map(tag => (
              <View key={tag} style={styles.tag}>
                <Text style={styles.tagText}>{tag}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Dynamic Nested Cards */}
        {items.length > 0 && (
          <View style={styles.nestedList}>
            {items.map((item, index) => (
              <NestedCard key={index} item={item} />
            ))}
          </View>
        )}
      </View>

      {/* Footer */}
      <View style={styles.cardFooter}>
        <TouchableOpacity style={styles.btnOutline} onPress={onMessage}>
          <Text style={styles.btnOutlineText}>Message</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.btnPrimary} onPress={onView}>
          <Text style={styles.btnPrimaryText}>View Profile</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}